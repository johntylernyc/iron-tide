import java.util.Properties
import org.gradle.api.file.FileSystemOperations
import javax.inject.Inject

plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.compose.compiler)
  alias(libs.plugins.kotlin.serialization)
}

// Apply google-services only when app/google-services.json is present so local builds work without Firebase config.
if (file("google-services.json").exists()) {
  apply(plugin = "com.google.gms.google-services")
}

/**
 * Stages the shared generated assets (`engine.js`, `rulebook.json`, `map.json`, built by `pnpm ios:assets`
 * and checked by CI) plus web art directly into Gradle's asset output — no Node required in Android Studio.
 */
abstract class StageAssetsTask @Inject constructor(
  private val fsOps: FileSystemOperations,
) : DefaultTask() {
  @get:InputFile
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val engineJs: RegularFileProperty

  @get:InputFile
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val rulebookJson: RegularFileProperty

  @get:InputFile
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val mapJson: RegularFileProperty

  @get:InputFile
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val reliefJpg: RegularFileProperty

  @get:InputDirectory
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val webPiecesDir: DirectoryProperty

  @get:InputDirectory
  @get:PathSensitive(PathSensitivity.RELATIVE)
  abstract val webBattle2dArtDir: DirectoryProperty

  @get:OutputDirectory
  abstract val outputDir: DirectoryProperty

  @TaskAction
  fun run() {
    val out = outputDir.get().dir("generated").asFile
    fsOps.sync {
      into(out)
      from(engineJs, rulebookJson, mapJson, reliefJpg)
      into("pieces") {
        from(webPiecesDir) {
          include("*.png")
          exclude(".*")
        }
      }
      into("battle2d") {
        from(webBattle2dArtDir) {
          include("bg/**", "sprites/**", "sprites.json")
          exclude("**/.*")
        }
      }
    }
  }
}

val repoRoot = rootProject.projectDir.resolve("../..").canonicalFile
val testBakedAssetsDir = layout.buildDirectory.dir("generated/irontide/test-assets")

fun StageAssetsTask.wireInputs() {
  val sharedGenerated = repoRoot.resolve("apps/ios/IronTide/Resources/Generated")
  engineJs.set(sharedGenerated.resolve("engine.js"))
  rulebookJson.set(sharedGenerated.resolve("rulebook.json"))
  mapJson.set(sharedGenerated.resolve("map.json"))
  reliefJpg.set(repoRoot.resolve("apps/web/src/data/relief.jpg"))
  webPiecesDir.set(repoRoot.resolve("apps/web/public/pieces"))
  webBattle2dArtDir.set(repoRoot.resolve("apps/web/public/battle2d"))
}

val generateTestAssets by tasks.registering(StageAssetsTask::class) {
  group = "irontide"
  description = "Stage engine.js, map.json, rulebook.json, and art for JVM unit tests"
  wireInputs()
  outputDir.set(testBakedAssetsDir)
}

val serverUrlOverride = (project.findProperty("IRONTIDE_SERVER_URL") as String?)?.trim()?.takeIf { it.isNotEmpty() }
if (serverUrlOverride != null) {
  require(serverUrlOverride.matches(Regex("^https?://[A-Za-z0-9._:/-]+$"))) {
    "Invalid IRONTIDE_SERVER_URL: must be an http(s):// URL without quotes or whitespace"
  }
}
val prodServerUrl = "https://irontide1942.com"
val stagingServerUrl = "https://staging.irontide1942.com"
val releaseServerUrl = serverUrlOverride?.takeIf { it.startsWith("https://") } ?: prodServerUrl
val debugServerUrl = serverUrlOverride ?: prodServerUrl

// Load optional release signing credentials from keystore.properties or environment variables.
val keystoreProps = Properties().apply {
  val f = rootProject.file("keystore.properties")
  if (f.exists()) f.inputStream().use { load(it) }
}
fun signingProp(propKey: String, envKey: String): String? =
  keystoreProps.getProperty(propKey)?.takeIf { it.isNotBlank() }
    ?: providers.environmentVariable(envKey).orNull?.takeIf { it.isNotBlank() }

// Resolve relative keystore paths against apps/android/ (rootProject), while preserving absolute paths.
fun resolveKeystoreFile(path: String?): File? = path?.let {
  val f = File(it)
  if (f.isAbsolute) f else rootProject.file(it)
}

val releaseKeystoreFile = resolveKeystoreFile(signingProp("storeFile", "IRONTIDE_KEYSTORE_PATH"))
val releaseKeystorePassword = signingProp("storePassword", "IRONTIDE_KEYSTORE_PASSWORD")
val releaseKeyAlias = signingProp("keyAlias", "IRONTIDE_KEY_ALIAS")
val releaseKeyPassword = signingProp("keyPassword", "IRONTIDE_KEY_PASSWORD")
val hasReleaseSigning = releaseKeystoreFile != null &&
  releaseKeystoreFile.exists() &&
  releaseKeystorePassword != null &&
  releaseKeyAlias != null &&
  releaseKeyPassword != null

val debugKeystoreOverrideFile = resolveKeystoreFile(signingProp("debugStoreFile", "IRONTIDE_DEBUG_KEYSTORE"))

android {
  namespace = "com.johntyler.irontide"
  compileSdk = 36

  defaultConfig {
    applicationId = "com.johntyler.irontide"
    minSdk = 33
    targetSdk = 36
    versionCode = (project.findProperty("IRONTIDE_VERSION_CODE") as String?)?.toIntOrNull() ?: 1
    versionName = (project.findProperty("IRONTIDE_VERSION_NAME") as String?) ?: "0.4.5"
    testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
  }

  signingConfigs {
    if (debugKeystoreOverrideFile != null && debugKeystoreOverrideFile.exists()) {
      getByName("debug") {
        storeFile = debugKeystoreOverrideFile
        storePassword = signingProp("debugStorePassword", "IRONTIDE_DEBUG_KEYSTORE_PASSWORD") ?: "android"
        keyAlias = signingProp("debugKeyAlias", "IRONTIDE_DEBUG_KEY_ALIAS") ?: "androiddebugkey"
        keyPassword = signingProp("debugKeyPassword", "IRONTIDE_DEBUG_KEY_PASSWORD") ?: "android"
      }
    }
    if (hasReleaseSigning) {
      val keystore = checkNotNull(releaseKeystoreFile)
      create("release") {
        storeFile = keystore
        storePassword = releaseKeystorePassword
        keyAlias = releaseKeyAlias
        keyPassword = releaseKeyPassword
      }
    }
  }

  buildTypes {
    debug {
      buildConfigField("String", "DEFAULT_SERVER_URL", "\"$debugServerUrl\"")
      buildConfigField("String", "PROD_SERVER_URL", "\"$prodServerUrl\"")
      buildConfigField("String", "STAGING_SERVER_URL", "\"$stagingServerUrl\"")
    }
    release {
      buildConfigField("String", "DEFAULT_SERVER_URL", "\"$releaseServerUrl\"")
      buildConfigField("String", "PROD_SERVER_URL", "\"$prodServerUrl\"")
      buildConfigField("String", "STAGING_SERVER_URL", "\"$stagingServerUrl\"")
      if (hasReleaseSigning) {
        signingConfig = signingConfigs.getByName("release")
      }
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildFeatures {
    compose = true
    buildConfig = true
    aidl = false
    shaders = false
  }

  sourceSets {
    getByName("androidTest") {
      assets.directories.add(repoRoot.resolve("packages/scenarios/scenarios").absolutePath)
    }
  }

  testOptions {
    unitTests.all {
      it.systemProperty("irontide.assetsDir", testBakedAssetsDir.get().dir("generated").asFile.absolutePath)
      it.systemProperty("irontide.scenariosDir", repoRoot.resolve("packages/scenarios/scenarios").absolutePath)
      it.systemProperty("irontide.repoRoot", repoRoot.absolutePath)
    }
  }

  packaging {
    resources {
      excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
  }
}

androidComponents {
  onVariants { variant ->
    val cap = variant.name.replaceFirstChar { it.uppercase() }
    val assetTask = tasks.register("generate${cap}IronTideAssets", StageAssetsTask::class.java) {
      group = "irontide"
      wireInputs()
    }
    variant.sources.assets?.addGeneratedSourceDirectory(assetTask, StageAssetsTask::outputDir)
  }
}

kotlin {
  jvmToolchain(17)
}

tasks.withType<Test>().configureEach {
  dependsOn(generateTestAssets)
}

if (serverUrlOverride != null && !serverUrlOverride.startsWith("https://")) {
  tasks.matching { it.name.contains("Release") }.configureEach {
    doFirst {
      error("Release builds require an https:// IRONTIDE_SERVER_URL (got: $serverUrlOverride)")
    }
  }
}

dependencies {
  val composeBom = platform(libs.androidx.compose.bom)
  implementation(composeBom)
  androidTestImplementation(composeBom)

  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.fragment)
  implementation(libs.androidx.credentials)
  implementation(libs.androidx.credentials.play.services)
  implementation(libs.googleid)
  implementation(libs.firebase.messaging)
  implementation(libs.androidx.lifecycle.runtime.ktx)
  implementation(libs.androidx.lifecycle.runtime.compose)
  implementation(libs.androidx.lifecycle.viewmodel.compose)
  implementation(libs.androidx.activity.compose)
  implementation(libs.androidx.window)
  implementation(libs.androidx.javascriptengine)
  implementation(libs.androidx.concurrent.futures.ktx)
  implementation(libs.kotlinx.coroutines.android)
  implementation(libs.kotlinx.serialization.json)

  implementation(libs.androidx.compose.ui)
  implementation(libs.androidx.compose.ui.tooling.preview)
  implementation(libs.androidx.compose.material3)
  implementation(libs.androidx.compose.material.icons)

  debugImplementation(libs.androidx.compose.ui.tooling)
  debugImplementation(libs.androidx.compose.ui.test.manifest)

  testImplementation(libs.junit)
  testImplementation(libs.kotlinx.coroutines.test)

  androidTestImplementation(libs.androidx.compose.ui.test.junit4)
  androidTestImplementation(libs.androidx.test.core)
  androidTestImplementation(libs.androidx.test.ext.junit)
  androidTestImplementation(libs.androidx.test.runner)
  androidTestImplementation(libs.androidx.test.espresso.core)
}
