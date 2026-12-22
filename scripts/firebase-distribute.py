#!/usr/bin/env python3
"""Upload a signed Android APK to Firebase App Distribution using a short-lived
OAuth2 access token minted via Workload Identity Federation.

Required env:
  ACCESS_TOKEN             Short-lived Google OAuth2 bearer token (cloud-platform scope)
  FIREBASE_PROJECT_NUMBER  Numeric GCP/Firebase project number (e.g. 220934040701)
  APK_PATH                 Path to the signed release APK
  FIREBASE_APP_ID          Firebase Android app ID, or GOOGLE_SERVICES_JSON path
Optional env:
  GOOGLE_SERVICES_JSON     Path to google-services.json (used to read mobilesdk_app_id)
  PACKAGE_NAME             Android package name in google-services.json (default: com.johntyler.irontide)
  UPLOAD_FILENAME          Filename reported to Firebase (default: basename of APK_PATH)
  TESTER_GROUPS            Comma-separated tester group aliases (e.g. testers)
  RELEASE_NOTES            Optional release notes attached to the release
  FIREBASE_API_BASE        Override API base URL (for tests only; loopback-only)
  POLL_INTERVAL_SECONDS    Override operation poll interval (default: 3)
"""

import http.client
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Refuse HTTP redirects so Authorization headers are never forwarded elsewhere."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, f"Unexpected redirect ({msg})", headers, fp)


_OPENER = urllib.request.build_opener(_NoRedirectHandler())
_SEGMENT = r"(?!\.{1,2}(?:/|$))[A-Za-z0-9._-]+"


class _TransientApiError(Exception):
    pass


def fail(msg: str) -> None:
    print(msg, file=sys.stderr)
    sys.exit(1)


def resolve_app_id(explicit: str, gs_path: str, package_name: str) -> str:
    if gs_path and os.path.isfile(gs_path):
        try:
            with open(gs_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except (OSError, json.JSONDecodeError) as err:
            fail(f"Failed to read GOOGLE_SERVICES_JSON ({gs_path}): {err}")
        for client in data.get("client") or []:
            if not isinstance(client, dict):
                continue
            info = client.get("client_info") or {}
            android = info.get("android_client_info") or {}
            if android.get("package_name") == package_name:
                app_id = (info.get("mobilesdk_app_id") or "").strip()
                if app_id:
                    return app_id
    return explicit.strip()


def api_request(
    method: str,
    url: str,
    token: str,
    data: bytes | None = None,
    headers: dict[str, str] | None = None,
    allow_transient: bool = False,
) -> dict:
    req_headers = {"Authorization": f"Bearer {token}"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with _OPENER.open(req, timeout=120) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as err:
        body = err.read(4096).decode("utf-8", errors="replace") if err.fp else ""
        msg = f"Firebase API {method} {url} failed with HTTP {err.code} ({err.reason}): {body}"
        if allow_transient and (err.code == 429 or err.code >= 500):
            raise _TransientApiError(msg) from err
        fail(msg)
    except (urllib.error.URLError, TimeoutError, http.client.HTTPException) as err:
        msg = f"Firebase API {method} {url} network error: {err}"
        if allow_transient:
            raise _TransientApiError(msg) from err
        fail(msg)
    except json.JSONDecodeError as err:
        fail(f"Firebase API {method} {url} returned invalid JSON: {err}")


def main() -> None:
    token = os.environ.get("ACCESS_TOKEN", "").strip()
    project_number = os.environ.get("FIREBASE_PROJECT_NUMBER", "").strip()
    apk_path = os.environ.get("APK_PATH", "").strip()
    gs_path = os.environ.get("GOOGLE_SERVICES_JSON", "").strip()
    package_name = os.environ.get("PACKAGE_NAME", "com.johntyler.irontide").strip()
    app_id = resolve_app_id(os.environ.get("FIREBASE_APP_ID", ""), gs_path, package_name)
    upload_filename = os.environ.get("UPLOAD_FILENAME", "").strip() or os.path.basename(apk_path)
    tester_groups_raw = os.environ.get("TESTER_GROUPS", "").strip()
    release_notes = os.environ.get("RELEASE_NOTES", "").strip()
    api_base = os.environ.get("FIREBASE_API_BASE", "https://firebaseappdistribution.googleapis.com").rstrip("/")
    poll_interval = float(os.environ.get("POLL_INTERVAL_SECONDS", "3"))

    if not token or not re.fullmatch(r"[A-Za-z0-9._~+/-]+=*", token):
        fail("Missing or invalid ACCESS_TOKEN")
    if not re.fullmatch(r"[0-9]+", project_number):
        fail("Missing or invalid FIREBASE_PROJECT_NUMBER")
    if not re.fullmatch(rf"1:{re.escape(project_number)}:android:[0-9a-fA-F]+", app_id):
        fail("Missing or invalid FIREBASE_APP_ID (must belong to FIREBASE_PROJECT_NUMBER)")
    if api_base != "https://firebaseappdistribution.googleapis.com" and not re.fullmatch(
        r"http://127\.0\.0\.1:[0-9]+", api_base
    ):
        fail(f"Refusing untrusted FIREBASE_API_BASE: {api_base}")
    if not apk_path or not os.path.isfile(apk_path):
        fail(f"APK not found: {apk_path}")
    if not re.fullmatch(r"[A-Za-z0-9._+-]+", upload_filename):
        fail(f"Invalid UPLOAD_FILENAME: {upload_filename}")

    groups: list[str] = []
    if tester_groups_raw:
        if not re.fullmatch(r"[A-Za-z0-9_-]+(,[A-Za-z0-9_-]+)*", tester_groups_raw):
            fail("Invalid TESTER_GROUPS (expected comma-separated aliases)")
        groups = [g for g in tester_groups_raw.split(",") if g]

    app_resource = f"projects/{project_number}/apps/{app_id}"
    with open(apk_path, "rb") as f:
        apk_bytes = f.read()

    print(f"Uploading {upload_filename} ({len(apk_bytes)} bytes) to {app_resource}...")
    upload_resp = api_request(
        "POST",
        f"{api_base}/upload/v1/{app_resource}/releases:upload",
        token,
        data=apk_bytes,
        headers={
            "X-Goog-Upload-Protocol": "raw",
            "X-Goog-Upload-File-Name": upload_filename,
            "Content-Type": "application/octet-stream",
        },
    )
    op_name = upload_resp.get("name")
    op_pattern = rf"{re.escape(app_resource)}/releases/{_SEGMENT}/operations/{_SEGMENT}"
    if not isinstance(op_name, str) or not re.fullmatch(op_pattern, op_name):
        fail(f"Unexpected upload response (invalid operation name): {upload_resp}")

    print(f"Waiting for Firebase release processing ({op_name})...")
    op_resp: dict = {}
    consecutive_errors = 0
    for _ in range(60):
        try:
            op_resp = api_request("GET", f"{api_base}/v1/{op_name}", token, allow_transient=True)
            consecutive_errors = 0
        except _TransientApiError as err:
            consecutive_errors += 1
            if consecutive_errors >= 3:
                fail(str(err))
            print(f"Transient poll error ({consecutive_errors}/3), retrying: {err}", file=sys.stderr)
            time.sleep(poll_interval)
            continue
        if op_resp.get("done") is True:
            break
        time.sleep(poll_interval)

    if op_resp.get("done") is not True:
        fail(f"Timed out waiting for Firebase release operation {op_name}")
    if op_resp.get("error"):
        fail(f"Firebase release upload failed: {json.dumps(op_resp['error'])}")

    response = op_resp.get("response") or {}
    release = response.get("release") or {}
    release_name = release.get("name")
    result_kind = response.get("result", "")
    console_uri = release.get("firebaseConsoleUri", "")
    rel_pattern = rf"{re.escape(app_resource)}/releases/{_SEGMENT}"
    if not isinstance(release_name, str) or not re.fullmatch(rel_pattern, release_name):
        fail(f"Upload operation completed with invalid release name: {op_resp}")

    print(f"Release ready ({result_kind}): {release_name}")

    if release_notes:
        notes_payload = json.dumps({"releaseNotes": {"text": release_notes}}).encode("utf-8")
        query = urllib.parse.urlencode({"updateMask": "releaseNotes.text"})
        api_request(
            "PATCH",
            f"{api_base}/v1/{release_name}?{query}",
            token,
            data=notes_payload,
            headers={"Content-Type": "application/json"},
        )
        print("Updated release notes.")

    if groups:
        dist_payload = json.dumps({"groupAliases": groups}).encode("utf-8")
        api_request(
            "POST",
            f"{api_base}/v1/{release_name}:distribute",
            token,
            data=dist_payload,
            headers={"Content-Type": "application/json"},
        )
        print(f"Distributed to tester groups: {', '.join(groups)}")

    if console_uri:
        print(f"Firebase Console: {console_uri}")


if __name__ == "__main__":
    main()
