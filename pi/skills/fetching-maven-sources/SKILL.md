---
name: fetching-maven-sources
description: Use when exploring the API surface, source code, KDoc/Javadoc, signatures, extension functions, classes, or packages of a Maven, Gradle, Maven Central, Google Maven, or AndroidX library dependency
---

# Fetching Maven Sources

## Overview

Explore library APIs by downloading sources JARs from public artifact repositories, not by reading `~/.gradle` cache paths. The Gradle cache is an implementation detail: unstable, machine-local, and easy to pollute or misread.

**Rule:** When you need a dependency's API surface, fetch its `-sources.jar` from Maven Central or Google's Android Maven repository into a temp/work directory.

## When to Use

Use this before touching a local Gradle cache when investigating:
- Maven/Gradle dependencies, coordinates, artifacts, versions
- AndroidX libraries, Google Maven artifacts, Jetpack APIs
- Kotlin extension functions, Java classes, public signatures
- KDoc/Javadoc or source-level behavior for a third-party library

## Repository URLs

| Repository | Use for | Sources URL pattern |
|---|---|---|
| Maven Central | Most non-AndroidX libraries | `https://repo1.maven.org/maven2/<group-path>/<artifact>/<version>/<artifact>-<version>-sources.jar` |
| Google Maven | AndroidX / Google Android artifacts | `https://dl.google.com/dl/android/maven2/<group-path>/<artifact>/<version>/<artifact>-<version>-sources.jar` |

Convert `groupId` dots to slashes: `androidx.core` → `androidx/core`.

## Quick Commands

```bash
# Always ask the OS for a temporary directory; do not assume /tmp exists or is writable.
workdir=$(mktemp -d)

# Maven Central example: com.squareup.okio:okio:3.9.0
mkdir -p "$workdir/okio-3.9.0"
curl -fL -o "$workdir/okio-3.9.0-sources.jar" \
  https://repo1.maven.org/maven2/com/squareup/okio/okio/3.9.0/okio-3.9.0-sources.jar
(cd "$workdir/okio-3.9.0" && jar xf ../okio-3.9.0-sources.jar)

# AndroidX example: androidx.core:core-ktx:1.12.0
mkdir -p "$workdir/core-ktx-1.12.0"
curl -fL -o "$workdir/core-ktx-1.12.0-sources.jar" \
  https://dl.google.com/dl/android/maven2/androidx/core/core-ktx/1.12.0/core-ktx-1.12.0-sources.jar
(cd "$workdir/core-ktx-1.12.0" && jar xf ../core-ktx-1.12.0-sources.jar)
```

Then inspect normally:

```bash
find "$workdir/core-ktx-1.12.0" -name '*.kt' -o -name '*.java'
grep -R "fun View\." "$workdir/core-ktx-1.12.0" --include='*.kt'
```

## If Sources Are Missing

1. Confirm coordinates/version and repository.
2. Try the artifact's `.pom` to identify relocation, classifiers, or modules.
3. If no sources JAR exists, download the binary JAR from the same repository and inspect signatures with `jar tf` / `javap`.
4. Only if the artifact is not publicly available and the user explicitly approves, consider local build caches.

## Red Flags

Stop and switch to repository download if you are about to run:

```bash
find ~/.gradle/caches ...
ls ~/.gradle/caches/modules-2/files-2.1/...
jar tf ~/.gradle/caches/.../*.jar
```

## Common Mistakes

| Mistake | Fix |
|---|---|
| Using `~/.gradle/caches` because it is “already there” | Fetch a fresh sources JAR by coordinate; caches are not stable API. |
| Looking only at binary JARs | Prefer `-sources.jar` for Kotlin extensions, KDoc/Javadoc, and source-level API shape. |
| Using Maven Central for AndroidX | Use `https://dl.google.com/dl/android/maven2/`. |
| Forgetting group path conversion | Replace dots with slashes in `groupId`. |
| Assuming `/tmp` exists or is writable | Use `workdir=$(mktemp -d)` and put downloads/extractions under `$workdir`. |
