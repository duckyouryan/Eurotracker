import 'package:evrotracker/screens/tracking_screen.dart';
import 'package:flutter/material.dart';

import 'main_screen.dart';

import 'dart:ui';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MyApp());
}

Color getSystemAccentColor() {
  Color? systemAccentColor;
  if (SystemColor.platformProvidesSystemColors) {
    if (PlatformDispatcher.instance.platformBrightness == Brightness.light) {
      systemAccentColor = SystemColor.light.accentColor.value;
    } else {
      systemAccentColor = SystemColor.dark.accentColor.value;
    }
  }

  return systemAccentColor ?? const Color(0xFF007AFF);
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: getSystemAccentColor(),
      brightness: Brightness.dark,
    );

    return MaterialApp(
      title: 'Трекер Европочты',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: colorScheme,
        // Фон у AppBar всегда, а не только когда под ним скроллится контент:
        // без этого M3 делает бар прозрачным/в цвет фона на месте.
        appBarTheme: AppBarThemeData(
          backgroundColor: colorScheme.surfaceContainerHigh,
          surfaceTintColor: Colors.transparent,
          scrolledUnderElevation: 0,
        ),
      ),
      initialRoute: '/',
      routes: {
        // When navigating to the "/" route, build the FirstScreen widget.
        '/': (context) => const MainScreen(),
        // When navigating to the "/second" route, build the SecondScreen widget.
        '/add': (context) => const TrackingScreen(),
      },
    );
  }
}
