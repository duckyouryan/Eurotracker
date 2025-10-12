import 'package:evropochta_tracker/widgets/squircle_border.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../services/bookmark_service.dart';
import 'package:figma_squircle/figma_squircle.dart';

class BookmarkCard extends StatelessWidget {
  final Bookmark bookmark;
  final VoidCallback onTap;

  const BookmarkCard({super.key, required this.bookmark, required this.onTap});

  String _formatStatus(String status) {
    const keyPhrase = 'Почтовое отправление прибыло для выдачи';
    return status.startsWith(keyPhrase) ? keyPhrase : status;
  }

  Color brighten(Color color, [double amount = 0.1]) {
    final hsl = HSLColor.fromColor(color);
    final hslBright = hsl.withLightness(
      (hsl.lightness + amount).clamp(0.0, 1.0),
    );
    return hslBright.toColor();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      decoration: ShapeDecoration(
        color: brighten(theme.canvasColor, 0.05),
        shape: SmoothRectangleBorder(
          borderRadius: SmoothBorderRadius(
            cornerRadius: 22,
            cornerSmoothing: 0.9,
          ),
        ),
      ),
      child: InkWell(
        onTap: onTap,
        customBorder: SquircleBorder(),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    bookmark.trackNumber,
                    style: theme.textTheme.titleLarge,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Последнее обновление: ${DateFormat('dd.MM.yy HH:mm').format(bookmark.lastChecked)}',
                    style: theme.textTheme.bodySmall,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                decoration: ShapeDecoration(
                  color: theme.colorScheme.secondary.withAlpha(15),
                  shape: SmoothRectangleBorder(
                    borderRadius: SmoothBorderRadius(
                      cornerRadius: 14,
                      cornerSmoothing: 0.9,
                    ),
                  ),
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 12,
                ),
                child: Text(
                  _formatStatus(bookmark.lastStatus),
                  style: theme.textTheme.bodyMedium,
                  maxLines: 5,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
