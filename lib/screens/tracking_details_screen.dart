import 'package:flutter/material.dart';

import '../models/parcel.dart';
import '../services/clipboard_service.dart'
    if (dart.library.js_interop) '../services/clipboard_service_web.dart';
import '../services/bookmark_service.dart';
import '../services/tracking_service.dart';
import '../widgets/snack.dart';
import '../widgets/tracking_result_view.dart';

class TrackingDetailsScreen extends StatefulWidget {
  final String trackNumber;
  final Parcel? parcel;
  final String? error;

  const TrackingDetailsScreen({
    super.key,
    required this.trackNumber,
    this.parcel,
    this.error,
  });

  @override
  State<TrackingDetailsScreen> createState() => _TrackingDetailsScreenState();
}

class _TrackingDetailsScreenState extends State<TrackingDetailsScreen> {
  final _store = BookmarkService();

  late Parcel? _parcel = widget.parcel;
  late String? _error = widget.error;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    if (widget.parcel != null && widget.error != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) showSnack(context, staleMessage);
      });
    }
  }

  Future<void> _removeBookmark() async {
    try {
      await _store.remove(widget.trackNumber);
    } catch (_) {
      if (mounted) showSnack(context, 'Не удалось удалить закладку');
      return;
    }
    if (!mounted) return;
    showSnack(context, 'Закладка "${widget.trackNumber}" удалена');
    Navigator.pop(context);
  }

  Future<void> _refreshTracking() async {
    if (_isLoading) return;
    setState(() => _isLoading = true);
    try {
      final parcel = await _store.load(widget.trackNumber, force: true);
      if (!mounted) return;
      setState(() {
        _parcel = parcel;
        _error = null;
      });
    } catch (e) {
      if (!mounted) return;
      if (_parcel != null) {
        showSnack(context, staleMessage);
      } else {
        setState(() => _error = errorText(e));
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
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
              onTap: () async {
                final messenger = ScaffoldMessenger.of(context);
                await copyText(widget.trackNumber);
                messenger.showSnackBar(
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
            itemBuilder: (context) => const [
              PopupMenuItem(
                value: 'refresh',
                padding: EdgeInsets.symmetric(horizontal: 12, vertical: 6),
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
                padding: EdgeInsets.symmetric(horizontal: 12, vertical: 6),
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
        child: TrackingResultView(
          isLoading: _isLoading,
          events: _parcel?.events,
          error: _error,
          initialMessage: 'Нет данных об отслеживании.',
        ),
      ),
    );
  }
}
