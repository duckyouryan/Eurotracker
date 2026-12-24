import 'package:flutter/material.dart';

import '../models/parcel.dart';
import 'tracking_event_card.dart';

class TrackingResultView extends StatefulWidget {
  final bool isLoading;
  final List<TrackingEvent>? events;
  final String? error;
  final String? initialMessage;

  const TrackingResultView({
    super.key,
    required this.isLoading,
    this.events,
    this.error,
    this.initialMessage,
  });

  @override
  State<TrackingResultView> createState() => _TrackingResultViewState();
}

class _TrackingResultViewState extends State<TrackingResultView> {
  // Один контроллер на время жизни экрана: раньше создавался в build(),
  // из-за чего скролл сбрасывался при каждом ребилде.
  final ScrollController _scrollController = ScrollController();

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context); // ← вот сюда
    if (widget.isLoading) {
      return const Padding(
        padding: EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 24),
            Text("Загружаем данные..."),
          ],
        ),
      );
    }
    final events = widget.events;
    if (events != null) {
      return Scrollbar(
        controller: _scrollController,
        radius: const Radius.circular(8),
        thickness: 6,
        thumbVisibility: true,
        interactive: true,
        child: SingleChildScrollView(
          controller: _scrollController,
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 16.0),
          child: Column(
            children: List.generate(events.length, (index) {
              final event = events[index];
              return TrackingEventCard(
                event: event,
                isFirst: index == 0,
                isLast: index == events.length - 1,
              );
            }),
          ),
        ),
      );
    } else if (widget.error != null) {
      return _buildInfoMessage(
        icon: Icons.error_outline,
        message: 'Ошибка: ${widget.error}',
        color: Colors.redAccent,
      );
    } else {
      return _buildInfoMessage(
        icon: Icons.search,
        message:
            widget.initialMessage ?? 'Здесь будут результаты отслеживания.',
        color: theme.colorScheme.primary,
      );
    }
  }

  Widget _buildInfoMessage({
    required IconData icon,
    required String message,
    Color color = Colors.grey,
  }) {
    return Center(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 48, color: color),
            const SizedBox(height: 16),
            Text(
              message,
              style: TextStyle(fontSize: 16),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
