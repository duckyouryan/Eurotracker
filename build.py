#!/usr/bin/env python3

import argparse
import concurrent.futures
import multiprocessing
import os
import platform
import shutil
import subprocess
import sys
import zipfile
from datetime import datetime
from pathlib import Path

from pathlib import Path
import shutil
import zipfile

def create_ipa(package_name: str, version: str, output_dir: Path | str) -> bool:
    root = Path(__file__).resolve().parent
    app = root / "build" / "ios" / "iphoneos" / "Runner.app"
    payload = root / "Payload"
    output_dir = Path(output_dir).expanduser().resolve()
    ipa_path = output_dir / f"{package_name}-{version}.ipa"
    zip_path = root / "Payload.zip"

    if not app.exists():
        print(f"Ошибка: {app} не найден\nСначала выполните: flutter build ios")
        return False

    output_dir.mkdir(parents=True, exist_ok=True)

    # Подготовка временной папки Payload
    if payload.exists():
        shutil.rmtree(payload)
    payload.mkdir()

    try:
        # Копируем .app внутрь Payload
        shutil.copytree(app, payload / "Runner.app")

        # Удаляем старый zip если есть
        if zip_path.exists():
            zip_path.unlink()

        # Создаём zip, записывая только файлы и сохраняя относительную структуру от root
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for file in payload.rglob("*"):
                if file.is_file():
                    arcname = file.relative_to(root)
                    zf.write(file, arcname)

        # Переименовываем zip в .ipa (заменяя старый, если нужно)
        if ipa_path.exists():
            ipa_path.unlink()
        zip_path.replace(ipa_path)

        print(f"IPA файл успешно создан: {ipa_path}")
        return True

    except Exception as e:
        print(f"Ошибка при создании IPA: {e}")
        # в случае ошибки возвращаем False
        return False

    finally:
        # Всегда очищаем временные артефакты
        try:
            if payload.exists():
                shutil.rmtree(payload)
        except Exception:
            pass
        try:
            if zip_path.exists() and not ipa_path.exists():
                zip_path.unlink()
        except Exception:
            pass

def clean_project():
    print("Очистка проекта...")
    commands = [
        "flutter clean",
        "rm -rf build",
        "rm -rf .dart_tool",
        "rm -rf .flutter-plugins",
        "rm -rf .flutter-plugins-dependencies",
        "rm -rf ios/Pods",
        "rm -rf ios/Podfile.lock",
        "rm -rf android/.gradle",
        "rm -rf pubspec.lock"
    ]
    for cmd in commands:
        try:
            subprocess.run(cmd, shell=True, check=True)
            print(f"✓ {cmd}")
        except subprocess.CalledProcessError:
            print(f"⚠️ Ошибка при выполнении: {cmd}")

def ensure_release_dir():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    release_dir = os.path.join(os.path.dirname(current_dir), "Release")
    os.makedirs(release_dir, exist_ok=True)
    return release_dir

def copy_build(src, dst, platform_name):
    if not os.path.exists(src):
        print(f"[{platform_name}] Предупреждение: файл сборки не найден: {src}")
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    try:
        if os.path.isdir(src):
            if os.path.exists(dst):
                shutil.rmtree(dst)
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)
        print(f"[{platform_name}] Файлы скопированы в: {dst}")
    except Exception as e:
        print(f"[{platform_name}] Ошибка при копировании: {e}")

def run_command(command, platform_name, env=None):
    start_time = datetime.now()
    print(f"[{platform_name}] Начало: {start_time.strftime('%H:%M:%S')}  -> {command}")
    try:
        result = subprocess.run(
            command, shell=True, check=True, capture_output=True, text=True, env=env
        )
        duration = (datetime.now() - start_time).total_seconds()
        print(f"[{platform_name}] Успешно за {duration:.1f}s")
        return True
    except subprocess.CalledProcessError as e:
        print(f"[{platform_name}] Ошибка:\n{e.stderr or e.stdout}")
        return False

def build_ios(package_name, version, output_dir):
    print("[iOS] Подготовка...")
    env = os.environ.copy()
    env["FLUTTER_XCODE_ONLY_ACTIVE_ARCH"] = "YES"
    env["DISABLE_MANUAL_TARGET_ORDER_BUILD_WARNING"] = "1"
    env["COMPILER_INDEX_STORE_ENABLE"] = "NO"

    if not run_command("cd ios && pod install --repo-update", "iOS-Pods"):
        return False

    if not run_command("flutter build ios --release --no-codesign", "iOS", env):
        return False

    # создаем ipa прямо вызовом встроенной функции
    if not create_ipa(package_name, version, output_dir):
        return False

    release_dir = ensure_release_dir()
    ios_dir = os.path.join(release_dir, "iOS")
    copy_build(str(Path(output_dir) / f"{package_name}-{version}.ipa"),
               os.path.join(ios_dir, f"{package_name}-{version}.ipa"),
               "iOS")
    os.remove(str(Path(output_dir) / f"{package_name}-{version}.ipa"))
    return True

def build_android(package_name, version, output_dir):
    env = os.environ.copy()
    env["GRADLE_OPTS"] = "-Dorg.gradle.daemon=true -Dorg.gradle.parallel=true -Dorg.gradle.configureondemand=true -Dorg.gradle.jvmargs=-Xmx4g"

    if not run_command("flutter build apk --target-platform android-arm,android-arm64 --split-per-abi", "Android-APK", env):
        return False

    release_dir = ensure_release_dir()
    android_dir = os.path.join(release_dir, "Android")
    apk_files = [
        ("build/app/outputs/flutter-apk/app-armeabi-v7a-release.apk", os.path.join(android_dir, f"{package_name}-arm.apk")),
        ("build/app/outputs/flutter-apk/app-arm64-v8a-release.apk", os.path.join(android_dir, f"{package_name}-arm64.apk")),
    ]
    for src, dst in apk_files:
        if os.path.exists(src):
            copy_build(src, dst, "Android-APK")

    if run_command("flutter build appbundle --target-platform android-arm,android-arm64", "Android-AAB", env):
        copy_build("build/app/outputs/bundle/release/app-release.aab",
                   os.path.join(android_dir, f"{package_name}.aab"),
                   "Android-AAB")
    os.system("sudo pkill java")
    return True

def build_macos(package_name, version, output_dir):
    env = os.environ.copy()
    env["MACOSX_DEPLOYMENT_TARGET"] = "10.14"
    env["COMPILER_INDEX_STORE_ENABLE"] = "NO"

    if not run_command("flutter build macos --release", "macOS", env):
        return False

    release_dir = ensure_release_dir()
    macos_dir = os.path.join(release_dir, "macOS")
    app_path = "build/macos/Build/Products/Release"
    if os.path.exists(app_path):
        app_files = [f for f in os.listdir(app_path) if f.endswith('.app')]
        if app_files:
            copy_build(os.path.join(app_path, app_files[0]),
                       os.path.join(macos_dir, f"{package_name}.app"),
                       "macOS")
        else:
            print("[macOS] Не найден .app файл в директории сборки")
    else:
        print("[macOS] Директория сборки не найдена")
    return True

def build_web(package_name, version, output_dir):
    if not run_command("flutter build web --release", "Web"):
        return False
    release_dir = ensure_release_dir()
    web_dir = os.path.join(release_dir, "Web")
    copy_build("build/web", web_dir, "Web")
    return True

def clean_build_files():
    print("Очистка временных файлов сборки...")
    commands = [
        "rm -rf build/ios",
        "rm -rf build/android",
        "rm -rf build/macos",
        "rm -rf build/web",
        "rm -rf .dart_tool/flutter_build",
        "rm -rf ios/build",
        "rm -rf android/build",
        "rm -rf android/app/build",
        "rm -rf macos/build",
    ]
    for cmd in commands:
        try:
            subprocess.run(cmd, shell=True, check=True)
            print(f"✓ {cmd}")
        except subprocess.CalledProcessError:
            print(f"⚠️ Ошибка при выполнении: {cmd}")

def detect_package_name():
    # пытаемся считать из pubspec.yaml, иначе берем имя папки проекта
    root = Path(__file__).resolve().parent
    pubspec = root / "pubspec.yaml"
    if pubspec.exists():
        try:
            for line in pubspec.read_text(encoding="utf-8").splitlines():
                if line.strip().startswith("name:"):
                    return line.split(":", 1)[1].strip()
        except Exception:
            pass
    return root.name

def main():
    parser = argparse.ArgumentParser(description="Сборка приложения под платформы")
    parser.add_argument("--parallel", "-p", action="store_true", help="Выполнять сборку параллельно")
    parser.add_argument("--platforms", nargs="+", choices=["ios", "android", "macos", "web"], help="Платформы для сборки")
    parser.add_argument("--clean", "-c", action="store_true", help="Очистить проект перед сборкой")
    parser.add_argument("--clean-temp", "-t", action="store_true", help="Очистить временные файлы после сборки")
    parser.add_argument("--package-name", "-n", help="Имя пакета/приложения (по умолчанию из pubspec или имени папки)")
    parser.add_argument("--version", "-v", default="1.0.0", help="Версия приложения (по умолчанию 1.0.0)")
    parser.add_argument("--output-dir", "-o", default=".", help="Куда положить итоговый ipa (по умолчанию текущая папка скрипта)")
    args = parser.parse_args()

    if args.clean:
        clean_project()
        print("\nПроект очищен. Выполните: flutter pub get\n")
        if not args.platforms:
            return

    package_name = args.package_name or detect_package_name()
    version = args.version
    output_dir = args.output_dir

    system = platform.system()
    available_platforms = {"ios": system == "Darwin", "android": True, "macos": system == "Darwin", "web": True}

    if args.platforms:
        platforms_to_build = {p: available_platforms[p] for p in args.platforms}
    else:
        platforms_to_build = available_platforms

    build_functions = {
        "ios": lambda: build_ios(package_name, version, output_dir),
        "android": lambda: build_android(package_name, version, output_dir),
        "macos": lambda: build_macos(package_name, version, output_dir),
        "web": lambda: build_web(package_name, version, output_dir),
    }

    platforms = [(name, func) for name, func in build_functions.items() if platforms_to_build.get(name)]

    if not platforms:
        print("Нет доступных платформ для сборки")
        return

    print(f"Пакет: {package_name}, версия: {version}")
    print(f"Начинаем сборку для: {', '.join(name for name, _ in platforms)}")
    run_command("flutter pub get", "Flutter")

    success = True
    if args.parallel:
        max_workers = min(len(platforms), multiprocessing.cpu_count())
        with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = {executor.submit(func): name for name, func in platforms}
            for future in concurrent.futures.as_completed(futures):
                name = futures[future]
                try:
                    if not future.result():
                        success = False
                        print(f"Сборка для {name} завершилась с ошибкой")
                except Exception as e:
                    success = False
                    print(f"Исключение при сборке {name}: {e}")
    else:
        for name, func in platforms:
            if not func():
                success = False
                print(f"Сборка для {name} завершилась с ошибкой")

    if success:
        print("\nСборка успешно завершена!")
        release_dir = ensure_release_dir()
        print(f"Релизы: {os.path.abspath(release_dir)}")
        if args.clean_temp:
            clean_build_files()
    else:
        print("\nСборка завершена с ошибками")
        sys.exit(1)

if __name__ == "__main__":
    main()
