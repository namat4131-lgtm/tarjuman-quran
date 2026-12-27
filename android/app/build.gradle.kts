plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.turjuman.quran"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.turjuman.quran"
        minSdk = 24
        targetSdk = 36
        versionCode = 4014
        versionName = "4.1.4"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Official AndroidX Browser Custom Tabs library for opening Google Qibla Finder
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
}
