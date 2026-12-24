import 'package:http/http.dart' as http;

/// Дефолт для web: браузер сам проверяет сертификаты.
http.Client createTrackingHttpClient() => http.Client();
