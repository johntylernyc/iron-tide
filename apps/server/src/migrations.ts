// Versioned schema migrations. Append new entries; never edit or reorder an applied one.
// Each runs once, in its own transaction, recorded in schema_migrations.
export interface Migration { id: number; name: string; sql: string }

/**
 * 0.4.2 splits Scandinavia into Finland, Iceland and Denmark, so a game still running from before cannot go on (its
 * state has the old map). John, 2026-12-22: those games end at the deploy, with a notice, and don't count as a win or a
 * loss for anyone (as a removal is not a loss: migration 18). Lobbies have no state yet and start on the new map;
 * finished games keep their result. The final state stays as it was, plus a diary note, but no view sends it any more
 * (games.ts view). The undo steps stay but are never used (undo needs a running game). Exported for the tests
 * (ended.test.ts). Running it again changes nothing.
 *
 * This is the one migration from 10 on that rewrites rows (server.test.ts allows it by id), on John's ruling. It only
 * makes rows an older server already makes itself when the last player leaves (games.ts handOverRunning): finished, no
 * winner, no deadline. An older server's timers skip them (status 'active' only), moves, undo and chat are refused (the
 * game isn't running), its list shows a finished game with no winner, and its view sends the old state with the note;
 * it ignores the two new columns. It never records a result for them: results are recorded only when a move wins.
 */
/** The update that ends a game for 0.4.2, without its "where": migration 21 and the startup check (games.ts endOldMapGames). */
export const END_GAMES_UPDATE = `update games set status = 'finished', ended_reason = 'update-0.4.2', ended_notice_due = true, winner = null,
             turn_deadline = null, grace_user = null, grace_final = false, warned = false, version = version + 1, updated_at = now(),
             state = case when state is null then null else jsonb_set(state, '{diary}', coalesce(state->'diary', '[]'::jsonb) || jsonb_build_array(
               jsonb_build_object('round', coalesce(state->'round', '0'::jsonb), 'power', coalesce(state->'active', '"G"'::jsonb), 'kind', 'note',
                 'text', 'This game was ended for the Iron Tide 0.4.2 update, which changed the map. It doesn''t count as a win or a loss for anyone.'))) end`;
export const END_OLD_GAMES_SQL = `
      ${END_GAMES_UPDATE}
       where status = 'active';`;

export const MIGRATIONS: Migration[] = [
  {
    id: 1,
    name: "initial schema",
    // Matches the schema the server created before migrations existed, so existing databases adopt it as-is.
    sql: `
      create extension if not exists pgcrypto;
      create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        email text unique not null,
        name text not null,
        pass_hash text not null,
        notify boolean not null default true,
        created_at timestamptz not null default now()
      );
      create table if not exists sessions (
        token text primary key,
        user_id uuid not null references users(id) on delete cascade,
        created_at timestamptz not null default now()
      );
      create table if not exists games (
        id uuid primary key default gen_random_uuid(),
        name text not null,
        status text not null default 'lobby',
        host_id uuid not null references users(id),
        invite_code text unique not null,
        config jsonb not null,
        state jsonb,
        version int not null default 0,
        history jsonb not null default '[]',
        turn_deadline timestamptz,
        warned boolean not null default false,
        winner text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );
      create table if not exists seats (
        game_id uuid not null references games(id) on delete cascade,
        power text not null,
        kind text not null default 'open',
        user_id uuid references users(id),
        primary key (game_id, power)
      );
      create table if not exists game_events (
        id bigserial primary key,
        game_id uuid not null references games(id) on delete cascade,
        version int not null,
        user_id uuid,
        kind text not null,
        payload jsonb,
        created_at timestamptz not null default now()
      );
      create table if not exists outbox (
        id bigserial primary key,
        to_email text not null, subject text not null, body text not null,
        provider text not null, created_at timestamptz not null default now()
      );`,
  },
  {
    id: 2,
    name: "hash session tokens",
    // Sessions now store sha256(token), never the token itself. Old plaintext sessions are dropped (players sign in again).
    sql: `
      delete from sessions;
      alter table sessions rename column token to token_hash;
      alter table sessions add column last_used_at timestamptz not null default now();
      create index if not exists sessions_user_idx on sessions(user_id);
      create index if not exists games_deadline_idx on games(turn_deadline) where status = 'active';
      create index if not exists seats_user_idx on seats(user_id);`,
  },
  {
    id: 3,
    name: "accounts: identities, email codes, handles, refreshable sessions, profiles",
    sql: `
      -- Accounts no longer need an email or a password: Apple, Google or an emailed code identify them.
      alter table users alter column email drop not null;
      alter table users alter column pass_hash drop not null;
      alter table users add column handle text;
      alter table users add column avatar text not null default 'anchor';
      alter table users add column analytics_id uuid not null default gen_random_uuid();
      update users set handle = 'player_' || substr(replace(id::text, '-', ''), 1, 8) where handle is null;
      alter table users alter column handle set not null;
      create unique index users_handle_idx on users (handle);

      create table identities (
        provider text not null,                 -- apple | google | email
        subject text not null,                  -- provider's stable user id (email: the lowercased address)
        user_id uuid not null references users(id) on delete cascade,
        email text,
        created_at timestamptz not null default now(),
        primary key (provider, subject)
      );
      create index identities_user_idx on identities(user_id);
      insert into identities (provider, subject, user_id, email)
        select 'email', lower(email), id, lower(email) from users where email is not null;

      create table email_codes (
        email text primary key,
        code_hash text not null,
        expires_at timestamptz not null,
        attempts int not null default 0,
        created_at timestamptz not null default now()
      );

      -- Sessions: a short-lived access token plus a rotating refresh token, one row per signed-in device.
      delete from sessions;
      alter table sessions rename column token_hash to access_hash;
      alter table sessions add column id uuid not null default gen_random_uuid() unique;
      alter table sessions add column refresh_hash text unique;
      alter table sessions add column access_expires_at timestamptz not null default now();
      alter table sessions add column refresh_expires_at timestamptz not null default now();
      alter table sessions add column platform text;
      alter table sessions add column label text;

      -- A deleted host must not block deleting their account.
      alter table games alter column host_id drop not null;

      -- The player's record of finished wars (no report documents, just the result).
      create table profile_wars (
        user_id uuid not null references users(id) on delete cascade,
        war_id text not null,
        finished_at timestamptz not null,
        power text not null, team text not null, result text not null,
        rounds int not null, winner text not null, reason text not null default '',
        source text not null default 'device',  -- device (uploaded once) | online (recorded by the server)
        primary key (user_id, war_id)
      );`,
  },
  {
    id: 4,
    name: "realtime events, chat reports and blocks",
    sql: `
      -- Every change to a game or its seats raises an event (delivered at commit) that the servers fan out over /ws.
      create function it_game_event() returns trigger language plpgsql as $$
      begin
        perform pg_notify('it_events', json_build_object('k', 'game', 'id', coalesce(NEW.id, OLD.id), 'v', coalesce(NEW.version, OLD.version))::text);
        return null;
      end $$;
      create trigger games_event after insert or update on games for each row execute function it_game_event();
      create function it_seat_event() returns trigger language plpgsql as $$
      begin
        perform pg_notify('it_events', json_build_object('k', 'game', 'id', coalesce(NEW.game_id, OLD.game_id))::text);
        return null;
      end $$;
      create trigger seats_event after insert or update or delete on seats for each row execute function it_seat_event();

      create table chat_reports (
        id bigserial primary key,
        reporter_id uuid references users(id) on delete set null,
        reported_id uuid references users(id) on delete set null,
        game_id uuid references games(id) on delete set null,
        message_id int,
        text text not null default '',
        reason text not null default '',
        status text not null default 'open',     -- open | actioned | dismissed
        created_at timestamptz not null default now()
      );
      create table blocks (
        user_id uuid not null references users(id) on delete cascade,
        blocked_id uuid not null references users(id) on delete cascade,
        created_at timestamptz not null default now(),
        primary key (user_id, blocked_id)
      );`,
  },
  {
    id: 5,
    name: "friends, invites, group lobbies",
    sql: `
      create table friendships (
        a uuid not null references users(id) on delete cascade,   -- who asked
        b uuid not null references users(id) on delete cascade,   -- who was asked
        status text not null default 'pending',                    -- pending | accepted
        created_at timestamptz not null default now(),
        primary key (a, b),
        check (a <> b)
      );
      create index friendships_b_idx on friendships(b);
      create table game_invites (
        id bigserial primary key,
        game_id uuid not null references games(id) on delete cascade,
        from_user uuid references users(id) on delete cascade,
        to_user uuid not null references users(id) on delete cascade,
        grp int not null,                                           -- index into games.config.groups
        status text not null default 'pending',                     -- pending | accepted | declined
        created_at timestamptz not null default now(),
        unique (game_id, to_user)
      );
      create index game_invites_to_idx on game_invites(to_user) where status = 'pending';
      alter table seats add column cpu_fill boolean not null default false;  -- CPU holding an empty seat; a player may take it over
      create index games_public_lobby_idx on games ((config->>'players')) where status = 'lobby' and (config->>'public')::boolean;`,
  },
  {
    id: 6,
    name: "gameplay analytics and idempotent actions",
    sql: `
      -- Gameplay analytics: what was played, under a random analytics_id (never a name, email or chat). Solo uploads also
      -- keep the platform and app version, and a signed-out upload a random install id (the columns below).
      alter table users add column share_analytics boolean not null default true;
      create table analytics_games (
        id text primary key,                     -- online:<game id> | solo:<client id>
        source text not null,                    -- online | solo
        analytics_id uuid,                       -- the uploader (solo) or null (online: see players)
        install_id uuid,                         -- signed-out solo uploads
        platform text, app_version text,
        seed bigint not null, toggles jsonb not null default '{}',
        players jsonb not null default '[]',     -- [{power, kind: human|bot, analytics_id?}]
        winner text, rounds int, final_digest text, verified boolean not null default false,
        started_at timestamptz, finished_at timestamptz,
        created_at timestamptz not null default now()
      );
      create index analytics_games_finished_idx on analytics_games(finished_at);
      create table analytics_actions (
        game_id text not null references analytics_games(id) on delete cascade,
        seq int not null,
        round int not null, phase text not null, power text not null,
        actor text not null,                     -- human | bot
        action jsonb not null,
        ms_into_turn int,
        undone boolean not null default false,
        primary key (game_id, seq)
      );
      create table action_requests (
        game_id uuid not null references games(id) on delete cascade,
        request_id text not null,
        created_at timestamptz not null default now(),
        primary key (game_id, request_id)
      );`,
  },
  {
    id: 7,
    name: "push devices",
    sql: `
      create table devices (
        token text primary key,
        user_id uuid not null references users(id) on delete cascade,
        session_id uuid references sessions(id) on delete cascade, -- signing out of that session forgets the device
        env text not null default 'production',
        created_at timestamptz not null default now(),
        last_seen timestamptz not null default now()
      );
      create index devices_user_idx on devices(user_id);`,
  },
  {
    id: 8,
    name: "chat push settings",
    sql: `
      -- Push notifications for chat, per channel: alliance ("team") on by default, the world channel ("all") off.
      alter table users add column push_team_chat boolean not null default true;
      alter table users add column push_global_chat boolean not null default false;
      -- When a chat push for a game and channel last went to a player (a burst of messages sends one push).
      create table chat_push_log (
        user_id uuid not null references users(id) on delete cascade,
        game_id uuid not null references games(id) on delete cascade,
        channel text not null,
        sent_at timestamptz not null default now(),
        primary key (user_id, game_id, channel)
      );`,
  },
  {
    id: 9,
    name: "report delivery, bans and Sign in with Apple revocation",
    sql: `
      -- Whether the moderator was told about a report. Reports filed before this are 'unknown' and are never re-sent.
      alter table chat_reports add column notify_state text not null default 'unknown'; -- pending | retrying | sent | no_provider | failed | unknown
      alter table chat_reports alter column notify_state set default 'pending';
      alter table chat_reports add column notify_attempts int not null default 0;
      alter table chat_reports add column next_notify_at timestamptz;
      alter table chat_reports add column notified_at timestamptz;
      alter table chat_reports add column last_error text;            -- "provider status 503", "network error": never message text or addresses
      alter table chat_reports add column resolved_at timestamptz;
      alter table chat_reports add column resolution text;
      create index chat_reports_notify_idx on chat_reports(next_notify_at) where notify_state in ('pending', 'retrying', 'no_provider');

      -- Bans, set by an operator with "node server.mjs moderation ban". The user row stays so an unban restores everything.
      create table bans (
        id bigserial primary key,
        user_id uuid references users(id) on delete set null,
        handle text,                              -- at the time of the ban, for the operator's listing; cleared if the account is deleted
        reason text not null,                     -- the moderator's words: no personal data
        created_at timestamptz not null default now(),
        expires_at timestamptz,                   -- null: until lifted
        lifted_at timestamptz,
        report_id bigint references chat_reports(id) on delete set null
      );
      create index bans_user_idx on bans(user_id);
      -- The sign-in identities a ban blocks (apple / google subject, or provider 'email' with a verified address), so the
      -- same Apple ID, Google account or address can't come back as a new account. Only a sha256 of each is kept
      -- (auth.ts banHash), so the table holds no readable subject or address and still outlives a deleted account.
      create table ban_identities (
        ban_id bigint not null references bans(id) on delete cascade,
        provider text not null,
        subject_hash text not null,
        primary key (ban_id, provider, subject_hash)
      );
      create index ban_identities_lookup_idx on ban_identities(provider, subject_hash);

      -- Sign in with Apple refresh tokens, kept only so account deletion can revoke them (encrypted, never returned or logged).
      create table apple_tokens (
        user_id uuid not null references users(id) on delete cascade,
        client_id text not null,                  -- the audience the sign-in came from: the bundle id (iOS) or the Services ID (web)
        token_enc text not null,
        key_id text not null,                     -- the Sign in with Apple key that encrypted it
        created_at timestamptz not null default now(),
        primary key (user_id, client_id)
      );
      -- Revocations still owed to Apple after an account was deleted (no link to the person).
      create table apple_revocations (
        id bigserial primary key,
        client_id text not null,
        token_enc text not null,
        key_id text not null,
        attempts int not null default 0,
        next_at timestamptz not null default now(),
        last_error text,
        created_at timestamptz not null default now()
      );`,
  },
  {
    id: 10,
    name: "ban reason categories and retention",
    sql: `
      -- A ban keeps a category, not free text; the moderator's words go in an optional note that is cleared with the
      -- account. Additive only (candidate 2): the old "reason" column stays, now optional, so code from before this
      -- migration still works after a rollback. Bans made before this keep their text in "reason" (read as the note,
      -- moderation.ts coalesce(note, reason)) with category 'other'; the default stays so older code can still insert.
      alter table bans add column reason_category text not null default 'other'
        check (reason_category in ('harassment', 'hate', 'spam', 'cheating', 'other'));
      alter table bans add column note text;
      alter table bans alter column reason drop not null;`,
  },
  {
    id: 11,
    name: "used ID tokens",
    sql: `
      -- Apple and Google ID tokens already used to delete a suspended account (sha256 of the token, never the token), kept
      -- until the token itself expires, so the same token can't be used twice.
      create table used_id_tokens (
        token_hash text primary key,
        expires_at timestamptz not null
      );
      create index used_id_tokens_expires_idx on used_id_tokens(expires_at);`,
  },
  {
    id: 12,
    name: "hiding single chat messages",
    sql: `
      -- What operators did to content ("node server.mjs moderation hide-message"), for audit. Ids and a reason category
      -- only: never message text or a player's personal data. No foreign key on the game, so the record outlives it.
      create table if not exists moderation_actions (
        id bigserial primary key,
        action text not null,                     -- hide_message | unhide_message
        operator text not null,                   -- who ran it: --operator, or the OS user
        game_id uuid,
        message_id int,
        reason text not null,                     -- a category (chat-moderation.ts HIDE_REASONS / UNHIDE_REASONS)
        report_id bigint references chat_reports(id) on delete set null,
        created_at timestamptz not null default now()
      );
      create index if not exists moderation_actions_target_idx on moderation_actions(game_id, message_id);
      -- Messages hidden from every game view. The game state keeps only the placeholder; the original text is kept here,
      -- for an appeal, until the retention period passes (the purge job, off by default, then sets it to null).
      create table hidden_messages (
        game_id uuid not null references games(id) on delete cascade,
        message_id int not null,
        original_text text,                       -- null once purged
        sender_power text not null,
        channel text not null,
        hidden_at timestamptz not null default now(),
        action_id bigint not null references moderation_actions(id),
        purged_at timestamptz,
        primary key (game_id, message_id)
      );
      create index hidden_messages_purge_idx on hidden_messages(hidden_at) where original_text is not null;`,
  },
  {
    id: 13,
    name: "name overrides and reports about names and games",
    sql: `
      -- The moderation audit (migration 12 creates it first; "if not exists" keeps this safe in either order). It holds ids, a reason category and the operator's name, never a name or message text. A target_id or
      -- game_id is a user or game uuid with no foreign key: it points at that account (or at the game, and through its
      -- seats at its players) for as long as the account or game exists, and stays after either is deleted.
      create table if not exists moderation_actions (
        id bigserial primary key,
        action text not null,                     -- hide_message | unhide_message | override_name | clear_override
        operator text not null,                   -- who ran it (--operator), or 'player' when a rename cleared an override
        game_id uuid,
        message_id int,
        reason text not null,                     -- a category, never free text
        report_id bigint references chat_reports(id) on delete set null,
        created_at timestamptz not null default now()
      );
      alter table moderation_actions add column if not exists target_type text;  -- user | game (name overrides)
      alter table moderation_actions add column if not exists target_id uuid;
      alter table moderation_actions add column if not exists override_id bigint;

      -- A neutral name shown in place of a player's name or handle, or a game's name ("node server.mjs moderation
      -- override-name"). The original stays where it is (users.name, users.handle, games.name), untouched; clearing the
      -- override shows it again. One override in force per target. It holds the target's uuid, the neutral text, a reason
      -- category and the operator's name. No foreign key: the row stays after the account or game is deleted, and its
      -- uuid then matches no row here.
      create table name_overrides (
        id bigserial primary key,
        target_type text not null check (target_type in ('user', 'game')),
        target_id uuid not null,
        field text not null default 'both' check (field in ('name', 'handle', 'both')), -- what of a user it covers (a game: 'name')
        shown_name text,                          -- shown in place of the name (null: the name is not covered)
        shown_handle text,                        -- shown in place of the handle: 'player-1234' (a hyphen, so never a real handle)
        reason text not null,                     -- a category (name-overrides.ts OVERRIDE_REASONS)
        operator text not null,
        report_id bigint references chat_reports(id) on delete set null,
        created_at timestamptz not null default now(),
        cleared_at timestamptz,
        cleared_by text,                          -- the operator, or 'player' (they picked a new name that passed the filter)
        clear_reason text
      );
      create unique index name_overrides_active_idx on name_overrides(target_type, target_id) where cleared_at is null;
      -- What every view reads: a copy of the override in force (null when none), kept in step by name-overrides.ts in the same
      -- transaction as name_overrides.
      alter table users add column shown_name text;
      alter table users add column shown_handle text;
      alter table games add column shown_name text;

      -- Reports about a player's name or a game (Open games and the lobby), in the same table and delivery as chat reports.
      alter table chat_reports add column target_type text not null default 'message'
        check (target_type in ('message', 'player_name', 'game_name', 'game_other'));
      -- One report per reporter per target: the reported player for a name, the game otherwise. Indexed on the existing
      -- reported_id and game_id columns, so account and game deletion (on delete set null) also clear the target.
      create unique index chat_reports_dedupe_idx on chat_reports
        (reporter_id, (target_type = 'player_name'), (case when target_type = 'player_name' then reported_id else game_id end))
        where target_type <> 'message';
      create index chat_reports_reporter_idx on chat_reports(reporter_id, created_at) where target_type <> 'message';`,
  },
  {
    id: 14,
    name: "undo snapshots in their own table",
    sql: `
      -- One row per undo step instead of every snapshot rewritten in games.history on each move; the number of rows is
      -- the undo depth (games.ts GAME_COLS). Snapshots hold no chat: undo always takes the chat from the current state
      -- (games.ts), so a moderator never has snapshots to scrub. games.history is no longer read; the server empties it
      -- on the next save and a later release drops it (additive here, so an older server can still run).
      create table game_undo (
        game_id uuid not null references games(id) on delete cascade,
        step int not null,
        state jsonb not null,
        primary key (game_id, step)
      );
      -- lz4 is faster than the default pglz on these large documents; skipped on a server built without it.
      do $$ begin
        alter table game_undo alter column state set compression lz4;
        alter table games alter column state set compression lz4;
      exception when others then null; end $$;
      -- The undo steps of turns in progress carry over.
      insert into game_undo (game_id, step, state)
        select g.id, e.ord, e.st - 'chat' from games g, jsonb_array_elements(g.history) with ordinality e(st, ord)
         where jsonb_array_length(g.history) > 0;
      -- Retried requests arrive within minutes; the timer deletes ids older than two days (games.ts pruneActionRequests).
      create index action_requests_created_idx on action_requests(created_at);`,
  },
  {
    id: 15,
    name: "turn emails only when no push arrived, unless asked",
    sql: `
      -- notify stays the on/off switch for turn emails. With it on, an email goes only when no push reached a device of
      -- the player, unless email_when_push is set (account setting "Always"). Existing players get the new default.
      alter table users add column email_when_push boolean not null default false;`,
  },
  {
    id: 16,
    name: "undo log for sending the diary a tail at a time",
    sql: `
      -- The last undos of a game: [{n, low}], n counting up, low the diary length the undo went back to. A client that
      -- holds the diary as of undo n gets entries from the lowest low after n (games.ts diaryFrom).
      alter table games add column diary_undos jsonb not null default '[]';`,
  },
  {
    id: 17,
    name: "auto-leave idle seats (the three strike rule)",
    sql: `
      -- A timed-out human turn gets one grace period (games.ts passOverdue): grace_user is the player it belongs to and
      -- turn_deadline its end; grace_final is set once the last push (15 minutes left) went out. Both clear when the turn
      -- moves on. An older server ignores them and passes the turn at the deadline as before.
      alter table games add column grace_user uuid;
      alter table games add column grace_final boolean not null default false;
      -- Timed-out turns per player and game: the first two get a grace period, the third removes the player at once.
      create table seat_timeouts (
        game_id uuid not null references games(id) on delete cascade,
        user_id uuid not null references users(id) on delete cascade,
        timeouts int not null default 0,
        primary key (game_id, user_id)
      );
      -- A loss the server recorded when it removed the player for not playing (the profile's auto-leave rate).
      -- Unused since migration 18 (John, 2026-12-20: a removal is not a loss); kept because migrations only add.
      alter table profile_wars add column auto_left boolean not null default false;`,
  },
  {
    id: 18,
    name: "auto-leave rate out of every online game started",
    sql: `
      -- One row per player and online game they held a seat in once it was running (games.ts recordPlays: at the start,
      -- or on taking over a CPU seat). auto_left_at is set when the server removed them for not playing. The profile's
      -- auto-leave rate is removed / all rows (John, 2026-12-20); a removal never touches the win/loss record.
      create table online_plays (
        user_id uuid not null references users(id) on delete cascade,
        game_id uuid not null references games(id) on delete cascade,
        started_at timestamptz not null default now(),
        auto_left_at timestamptz,
        primary key (user_id, game_id)
      );
      -- Games already running or finished count for the players still seated in them (a seat left with Leave has no
      -- player any more, so those games are not counted).
      insert into online_plays (user_id, game_id, started_at)
        select distinct s.user_id, s.game_id, g.created_at from seats s join games g on g.id = s.game_id
         where s.user_id is not null and g.status in ('active', 'finished')
        on conflict do nothing;`,
  },
  {
    id: 19,
    name: "undo steps keep their action",
    sql: `
      -- Each undo step keeps the action that ran on its state, and that action's planned order (games.ts storedOrder),
      -- so one order can be cancelled and the others replayed (POST /games/:id/cancel, #225). Steps saved before this
      -- have neither: those turns use Undo only (ordersOf). Additive: an older server ignores the columns.
      alter table game_undo add column act jsonb;
      alter table game_undo add column ord jsonb;`,
  },
  {
    id: 20,
    name: "android push devices",
    sql: `
      -- Which push service a device token belongs to: Apple APNs (ios) or Firebase Cloud Messaging (android).
      alter table devices add column platform text not null default 'ios' check (platform in ('ios', 'android'));`,
  },
  {
    id: 21,
    name: "end games still running on the old map (0.4.2)",
    sql: `
      -- Why a game ended without a result (ended.ts ENDED): null for every other ending (a win, a draw, or the last player
      -- leaving). A game with a reason has no winner and counts for nobody: no profile_wars row, no analytics result.
      alter table games add column ended_reason text;
      -- A push is still owed to its seated players about that ending (games.ts notifyEnded, on the timer; never email).
      alter table games add column ended_notice_due boolean not null default false;
      ${END_OLD_GAMES_SQL}`,
  },
  {
    id: 22,
    name: "forfeits, grace periods and turn times (0.4.4)",
    sql: `
      -- The profile's three reliability rates, each out of the online games the player started (#261): a Forfeit (Leave
      -- from a running game, never a loss: John, 2026-12-21), a game they used a grace period in, and a removal
      -- (auto_left_at, migration 18). A Leave before this release left no trace, so forfeits count from 0.4.4 on. Games
      -- graced before this release are found from seat_timeouts (accounts.ts reliabilityOf), so nothing is rewritten.
      alter table online_plays add column forfeited_at timestamptz;
      alter table online_plays add column graced boolean not null default false;
      -- One row per turn a player held: when it started and ended, and how (played, auto_pass: the CPU passed it after a
      -- Leave, forfeit, timeout: removed). Feeds the profile's turn time. CPU turns have no row.
      create table turn_log (
        game_id uuid not null references games(id) on delete cascade,
        round int not null,
        power text not null,
        user_id uuid references users(id) on delete set null,
        started_at timestamptz not null default now(),
        ended_at timestamptz,
        ended_by text check (ended_by in ('played', 'auto_pass', 'forfeit', 'timeout')),
        graced boolean not null default false
      );
      create index turn_log_user on turn_log (user_id) where user_id is not null;
      create index turn_log_open on turn_log (game_id) where ended_at is null;`,
  },
  {
    id: 23,
    name: "war lines (0.4.4)",
    sql: `
      -- One line per player, war and power: the counts behind the profile's play-style analytics (#261, packages/warbook
      -- statline.ts). war_id is profile_wars.war_id ('online:<game>' or the device's id). Online lines are written when
      -- a war finishes and backfilled at boot from finished games (profiles.ts); device lines come with the upload.
      create table war_lines (
        user_id uuid not null references users(id) on delete cascade,
        war_id text not null,
        power text not null,
        source text not null check (source in ('online', 'device')),
        finished_at timestamptz not null,
        line jsonb not null,
        primary key (user_id, war_id, power)
      );
      create index war_lines_online on war_lines (power) where source = 'online';`,
  },
];
