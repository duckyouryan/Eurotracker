import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/tracking_result.dart';
import '../services/bookmark_service.dart';
import '../services/tracking_service.dart';
import '../services/tracking_cache_service.dart';
import '../widgets/tracking_result_view.dart';

class TrackingDetailsScreen extends StatefulWidget {
  final String trackNumber;
  final TrackingResult? result;

  const TrackingDetailsScreen({
    super.key,
    required this.trackNumber,
    required this.result,
  });

  @override
  State<TrackingDetailsScreen> createState() => _TrackingDetailsScreenState();
}

class _TrackingDetailsScreenState extends State<TrackingDetailsScreen> {
  final _bookmarkService = BookmarkService();
  final _cacheService = TrackingCacheService(); // существующие сервисы
  final _trackingService = EvropochtaTrackingService();

  Future<TrackingResult?>? _fetchedFuture;
  TrackingResult? _fetchedResult;

  @override
  void initState() {
    super.initState();
    // по умолчанию используем widget.result; _fetchedFuture null означает "не запрашивали"
    _fetchedResult = null;
  }

  Future<void> _removeBookmark() async {
    await _bookmarkService.removeBookmark(widget.trackNumber);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Закладка "${widget.trackNumber}" удалена')),
    );
    Navigator.pop(context, true);
  }

  Future<TrackingResult?> _loadFromService() async {
    final fresh = await _trackingService.getTrackingData(widget.trackNumber);
    await _cacheService.set(widget.trackNumber, fresh);
    return fresh;
  }

  void _refreshTracking() {
    setState(() {
      _fetchedFuture = _loadFromService();
    });

    // обработка результата и сохранение в _fetchedResult происходит в FutureBuilder,
    // но можно дополнительно показать SnackBar при завершении
    _fetchedFuture!
        .then((res) {
          if (!mounted) return;
          setState(() => _fetchedResult = res);
        })
        .catchError((_) {
          if (!mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Ошибка при обновлении'),
              duration: Duration(seconds: 2),
            ),
          );
        });
  }

  @override
  Widget build(BuildContext context) {
    final initial = widget.result;

    return Scaffold(
      appBar: AppBar(
        actionsPadding: const EdgeInsets.only(right: 8),
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: Text(widget.trackNumber, overflow: TextOverflow.ellipsis),
            ),
            const SizedBox(width: 6),
            InkWell(
              borderRadius: BorderRadius.circular(16),
              onTap: () {
                Clipboard.setData(ClipboardData(text: widget.trackNumber));
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Скопировано в буфер обмена'),
                    duration: Duration(seconds: 1),
                  ),
                );
              },
              child: const Padding(
                padding: EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                child: Icon(Icons.copy, size: 16, color: Colors.grey),
              ),
            ),
          ],
        ),
        actions: [
          PopupMenuButton<String>(
            onSelected: (value) {
              if (value == 'refresh') {
                _refreshTracking();
              } else if (value == 'delete') {
                _removeBookmark();
              }
            },
            itemBuilder:
                (context) => const [
                  PopupMenuItem(
                    value: 'refresh',
                    padding: EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.refresh, size: 18),
                        SizedBox(width: 12),
                        Text('Обновить', style: TextStyle(fontSize: 14)),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'delete',
                    padding: EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.delete, size: 18, color: Colors.red),
                        SizedBox(width: 12),
                        Text('Удалить', style: TextStyle(fontSize: 14)),
                      ],
                    ),
                  ),
                ],
            icon: Icon(Icons.more_vert),
          ),
        ],
      ),
      body: SafeArea(
        child: Builder(
          builder: (context) {
            // Если обновляли — используем FutureBuilder, иначе показываем initial (widget.result)
            if (_fetchedFuture != null) {
              return FutureBuilder<TrackingResult?>(
                future: _fetchedFuture,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(child: CircularProgressIndicator());
                  } else if (snapshot.hasError) {
                    return Center(child: Text('Ошибка: ${snapshot.error}'));
                  } else {
                    final result = snapshot.data ?? initial ?? _fetchedResult;
                    if (result == null) {
                      return const Center(
                        child: Text('Нет данных об отслеживании.'),
                      );
                    }
                    return TrackingResultView(
                      isLoading: false,
                      result: result,
                      initialMessage: 'Нет данных для отображения.',
                    );
                  }
                },
              );
            } else {
              final result = initial ?? _fetchedResult;
              if (result == null) {
                return const Center(child: Text('Нет данных об отслеживании.'));
              }
              return TrackingResultView(
                isLoading: false,
                result: result,
                initialMessage: 'Нет данных для отображения.',
              );
            }
          },
        ),
      ),
    );
  }
}
