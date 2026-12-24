import 'package:flutter/services.dart';

/// Нативные платформы: платформенный Clipboard.
Future<void> copyText(String text) =>
    Clipboard.setData(ClipboardData(text: text));
