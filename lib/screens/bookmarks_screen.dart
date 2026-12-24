import 'package:flutter/material.dart';

import '../models/parcel.dart';
import '../services/bookmark_service.dart';
import '../services/tracking_service.dart';
import '../widgets/bookmark_card.dart';
import '../widgets/snack.dart';
import 'tracking_details_screen.dart';

class BookmarksScreen extends StatefulWidget {
  const BookmarksScreen({super.key});

  @override
  State<BookmarksScreen> createState() => _BookmarksScreenState();
}

class _BookmarksScreenState extends State<BookmarksScreen> {
  final _store = BookmarkService();

  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _store.addListener(_onBookmarksChanged);
    _store.ready.then(
      (_) => _finishLoading(),
      onError: (_) {
        _finishLoading();
        if (mounted) showSnack(context, 'Не удалось прочитать закладки');
      },
    );
  }

  @override
  void dispose() {
    _store.removeListener(_onBookmarksChanged);
    super.dispose();
  }

  void _onBookmarksChanged() {
    if (mounted) setState(() {});
  }

  void _finishLoading() {
    if (mounted) setState(() => _isLoading = false);
  }

  Future<void> _refreshAll() async {
    final bookmarks = _store.bookmarks;
    var failed = 0;
    await Future.wait(
      bookmarks.map((b) async {
        try {
          await _store.load(b.trackNumber, force: true);
        } catch (_) {
          failed++;
        }
      }),
    );
    if (mounted && failed > 0) {
      showSnack(context, 'Не удалось обновить: $failed из ${bookmarks.length}');
    }
  }

  Future<void> _openTrackingDetails(String trackNumber) async {
    final navigator = Navigator.of(context);
    final dialog = DialogRoute<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => const Center(child: CircularProgressIndicator()),
    );
    navigator.push(dialog);

    Parcel? parcel;
    String? error;
    var cancelled = false;
    try {
      parcel = await _store.load(trackNumber);
    } catch (e) {
      error = errorText(e);
      final saved = _store.find(trackNumber);
      if (saved != null && saved.events.isNotEmpty) parcel = saved;
    } finally {
      cancelled = !dialog.isActive;
      if (!cancelled) navigator.removeRoute(dialog);
    }
    if (cancelled || !mounted) return;

    await navigator.push(
      MaterialPageRoute<void>(
        builder: (_) => TrackingDetailsScreen(
          trackNumber: trackNumber,
          parcel: parcel,
          error: error,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bookmarks = _store.bookmarks;
    final theme = Theme.of(context);
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (bookmarks.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.bookmarks_outlined,
                size: 64,
                color: theme.colorScheme.primary,
              ),
              const SizedBox(height: 16),
              Text(
                'У вас пока нет отправлений.',
                style: theme.textTheme.bodyLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 50),
            ],
          ),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _refreshAll,
      child: LayoutBuilder(
        builder: (context, constraints) {
          // Адаптивная сетка: ширина экрана / 600 с округлением вверх —
          // <=600px одна карточка, <=1200 две, <=1800 три и т.д.
          const breakpoint = 600.0;
          const spacing = 12.0;
          final columns = (constraints.maxWidth / breakpoint).ceil().clamp(
            1,
            100,
          );
          final cardWidth =
              (constraints.maxWidth - 32 - spacing * (columns - 1)) / columns;

          return SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: spacing,
              runSpacing: spacing,
              children: [
                for (final bookmark in bookmarks)
                  SizedBox(
                    width: cardWidth,
                    child: BookmarkCard(
                      bookmark: bookmark,
                      onTap: () => _openTrackingDetails(bookmark.trackNumber),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}
