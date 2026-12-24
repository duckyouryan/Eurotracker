import 'package:flutter/material.dart';

import '../models/parcel.dart';
import '../services/bookmark_service.dart';
import '../services/tracking_service.dart';
import '../widgets/brighten.dart';
import '../widgets/snack.dart';
import '../widgets/squircle_border.dart';
import '../widgets/tracking_result_view.dart';

class TrackingScreen extends StatefulWidget {
  const TrackingScreen({super.key});

  @override
  State<TrackingScreen> createState() => _TrackingScreenState();
}

class _TrackingScreenState extends State<TrackingScreen> {
  final _textController = TextEditingController();
  final _store = BookmarkService();

  bool _isLoading = false;
  Parcel? _parcel;
  String? _error;
  String? _searched;

  bool get _showsSearched =>
      _searched != null && _searched == _textController.text.trim();

  @override
  void dispose() {
    _textController.dispose();
    super.dispose();
  }

  Future<void> _load(String number, {bool force = false}) async {
    setState(() => _isLoading = true);
    try {
      final parcel = await _store.load(number, force: force);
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
        final saved = _store.find(number);
        if (saved != null && saved.events.isNotEmpty) {
          setState(() => _parcel = saved);
          showSnack(context, staleMessage);
        } else {
          setState(() => _error = errorText(e));
        }
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _trackPackage() async {
    final number = _textController.text.trim();
    if (number.isEmpty) return;

    FocusScope.of(context).unfocus();
    setState(() {
      _searched = number;
      _parcel = null;
      _error = null;
    });
    await _load(number);
  }

  Future<void> _refreshTracking() async {
    final number = _searched;
    if (number == null || _isLoading) return;
    await _load(number, force: true);
  }

  Future<void> _toggleBookmark() async {
    final number = _searched;
    if (number == null) return;

    try {
      if (_store.find(number) != null) {
        await _store.remove(number);
      } else {
        await _store.add(_parcel ?? await _store.load(number));
      }
    } catch (e) {
      if (mounted) {
        showSnack(context, 'Не удалось изменить закладку: ${errorText(e)}');
      }
    }
  }

  void _clearSearch() {
    _textController.clear();
    setState(() {
      _searched = null;
      _parcel = null;
      _error = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Новое отправление")),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: RefreshIndicator(
                onRefresh: _refreshTracking,
                child: TrackingResultView(
                  isLoading: _isLoading,
                  events: _parcel?.events,
                  error: _error,
                  initialMessage: 'Введите трек-номер и нажмите кнопку поиска.',
                ),
              ),
            ),
            ListenableBuilder(
              listenable: Listenable.merge([_store, _textController]),
              builder: (context, _) => Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                child: TextField(
                  textInputAction: TextInputAction.done,
                  controller: _textController,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w300,
                  ),
                  decoration: InputDecoration(
                    filled: true,
                    fillColor: Theme.of(context).primaryColor.brighten(0.08),
                    labelText: 'Трек-номер',
                    border: SquircleBorder(
                      borderColor: Colors.transparent,
                      borderWidth: 1,
                      smoothness: 0.9,
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      vertical: 15,
                      horizontal: 16,
                    ),
                    suffixIcon: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (_showsSearched)
                          IconButton(
                            icon: Icon(
                              _store.find(_searched!) != null
                                  ? Icons.star_rounded
                                  : Icons.star_outline_rounded,
                              color: _store.find(_searched!) != null
                                  ? Colors.amber.shade700
                                  : Colors.grey.shade600,
                            ),
                            tooltip: 'Добавить/удалить из закладок',
                            onPressed: _toggleBookmark,
                          ),
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: IconButton(
                            icon: Icon(
                              _showsSearched
                                  ? Icons.close_rounded
                                  : Icons.search,
                            ),
                            onPressed: _isLoading
                                ? null
                                : (_showsSearched
                                      ? _clearSearch
                                      : _trackPackage),
                          ),
                        ),
                      ],
                    ),
                  ),
                  onSubmitted: (_) {
                    if (!_isLoading) _trackPackage();
                    FocusScope.of(context).unfocus();
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
