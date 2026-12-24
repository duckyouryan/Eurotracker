import 'dart:js_interop';

import 'package:flutter/services.dart';

@JS('navigator.clipboard.writeText')
external JSPromise<JSAny?> _writeText(JSString text);

/// Web: Clipboard.setData из Flutter на Safari теряет transient activation
/// (запрос уходит после микрозадач платформенного канала — и браузер молча
/// не пишет). Дёргаем navigator.clipboard.writeText напрямую и синхронно
/// из обработчика клика, пока жест ещё жив.
Future<void> copyText(String text) async {
  try {
    await _writeText(text.toJS).toDart;
  } catch (_) {
    // Нет clipboard API (не-secure origin) — падаем обратно на Flutter.
    await Clipboard.setData(ClipboardData(text: text));
  }
}
