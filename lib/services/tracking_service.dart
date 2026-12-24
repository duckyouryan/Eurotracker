import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:html/parser.dart' as html_parser;

import '../models/parcel.dart';
import 'tracking_http_client.dart'
    if (dart.library.io) 'tracking_http_client_io.dart';

const _userAgent =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 '
    '(KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

final _client = createTrackingHttpClient();

const _loadError = 'Не удалось загрузить данные. Проверьте соединение';

class TrackingException implements Exception {
  final String message;

  TrackingException(this.message);
}

String errorText(Object error) =>
    error is TrackingException ? error.message : 'Что-то пошло не так';

Future<List<TrackingEvent>> fetchTracking(String trackNumber) async {
  final number = trackNumber.replaceAll(RegExp(r'\s+'), '');
  if (number.isEmpty) {
    throw TrackingException('Укажите номер отправления');
  }

  final Object? decoded;
  try {
    final uri = Uri.https('evropochta.by', '/mvc/application/ops/tracking/', {
      'number': number,
    });
    final response = await _client
        .get(
          uri,
          headers: kIsWeb
              ? null
              : {
                  'User-Agent': _userAgent,
                  'Accept': 'application/json, text/plain, */*',
                  'Referer': 'https://evropochta.by/',
                },
        )
        .timeout(const Duration(seconds: 20));
    if (response.statusCode != 200) throw TrackingException(_loadError);
    decoded = jsonDecode(utf8.decode(response.bodyBytes));
  } on TrackingException {
    rethrow;
  } on TimeoutException {
    throw TrackingException('Превышено время ожидания ответа от сайта');
  } catch (e) {
    debugPrint('fetchTracking($number) failed: $e');
    throw TrackingException(_loadError);
  }

  if (decoded is List) {
    final events = <TrackingEvent>[];
    for (final item in decoded) {
      if (item is! Map) continue;
      final parts = (item['timeX'] ?? '').toString().trim().split(
        RegExp(r'\s+'),
      );
      final comment =
          html_parser
              .parseFragment((item['client_info'] ?? '').toString())
              .text
              ?.trim() ??
          '';
      if (comment.isEmpty && parts.first.isEmpty) continue;
      events.add(
        TrackingEvent(
          date: parts.first,
          time: parts.length > 1 ? parts[1] : '',
          comment: comment,
        ),
      );
    }
    if (events.isEmpty) throw TrackingException('Неправильный трек-номер');
    return events;
  }

  if (decoded is Map && decoded['Error'] != null) {
    if (decoded['Error'] == 100) {
      throw TrackingException(
        (decoded['ErrorDescription'] ?? 'Укажите номер отправления').toString(),
      );
    }
    throw TrackingException('Неправильный трек-номер');
  }

  throw TrackingException(_loadError);
}
