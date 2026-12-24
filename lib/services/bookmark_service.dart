import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/parcel.dart';
import 'tracking_service.dart';

class BookmarkService extends ChangeNotifier {
  static final BookmarkService _instance = BookmarkService._();

  factory BookmarkService() => _instance;

  BookmarkService._();

  static const _key = 'smart_bookmarks';
  static const _freshFor = Duration(minutes: 30);

  late final Future<void> ready = _read();

  final List<Parcel> _bookmarks = [];

  List<Parcel> get bookmarks => List.unmodifiable(_bookmarks);

  Parcel? find(String trackNumber) {
    for (final b in _bookmarks) {
      if (b.trackNumber == trackNumber) return b;
    }
    return null;
  }

  Future<void> _read() async {
    final prefs = await SharedPreferences.getInstance();
    for (final json in prefs.getStringList(_key) ?? <String>[]) {
      try {
        final parcel = Parcel.fromJson(
          jsonDecode(json) as Map<String, dynamic>,
        );
        if (parcel.trackNumber.isNotEmpty) _bookmarks.add(parcel);
      } catch (e) {
        debugPrint('Bookmark skipped: $e');
      }
    }
    for (final key in prefs.getKeys().toList()) {
      if (key.startsWith('cache_')) await prefs.remove(key);
    }
    notifyListeners();
  }

  Future<void> _save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_key, [
      for (final b in _bookmarks) jsonEncode(b.toJson()),
    ]);
    notifyListeners();
  }

  Future<Parcel> load(String trackNumber, {bool force = false}) async {
    await ready;
    final saved = find(trackNumber);
    if (!force &&
        saved != null &&
        saved.events.isNotEmpty &&
        DateTime.now().difference(saved.lastChecked) < _freshFor) {
      return saved;
    }

    final events = await fetchTracking(trackNumber);
    final fresh = Parcel(
      trackNumber: trackNumber,
      lastStatus: events.first.comment,
      lastChecked: DateTime.now(),
      events: events,
    );

    final index = _bookmarks.indexWhere((b) => b.trackNumber == trackNumber);
    if (index != -1) {
      _bookmarks[index] = fresh;
      await _save();
    }
    return fresh;
  }

  Future<void> add(Parcel parcel) async {
    await ready;
    _bookmarks.removeWhere((b) => b.trackNumber == parcel.trackNumber);
    _bookmarks.insert(0, parcel);
    await _save();
  }

  Future<void> remove(String trackNumber) async {
    await ready;
    _bookmarks.removeWhere((b) => b.trackNumber == trackNumber);
    await _save();
  }
}
