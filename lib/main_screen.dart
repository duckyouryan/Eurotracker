import 'package:flutter/material.dart';
import 'screens/tracking_screen.dart';

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        actionsPadding: EdgeInsets.only(right: 8),
        title: Text("Трекер Европочты"),
        actions: [
          IconButton(
            icon: const Icon(Icons.bookmark),
            tooltip: 'Закладки',
            onPressed: () {
                Navigator.pushNamed(context, '/bookmarks');
            },
          ),
        ],
      ),
      body: TrackingScreen(),
    );
  }
}
