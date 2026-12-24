import 'package:flutter/material.dart';

// Хардкод нарочно: версию правим руками при бампе pubspec.yaml.
const String _appVersion = '1.4.0';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('О приложении')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const SizedBox(height: 16),
          Center(
            child: Container(
              padding: const EdgeInsets.all(20),
              decoration: ShapeDecoration(
                color: theme.colorScheme.primaryContainer,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(24),
                ),
              ),
              child: Icon(
                Icons.local_shipping_outlined,
                size: 48,
                color: theme.colorScheme.onPrimaryContainer,
              ),
            ),
          ),
          const SizedBox(height: 16),
          Center(
            child: Text('Eurotracker', style: theme.textTheme.headlineSmall),
          ),
          const SizedBox(height: 4),
          Center(
            child: Text(
              'Версия $_appVersion',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
          const SizedBox(height: 32),
          _section(
            context,
            'Что это',
            'Приложение для удобного отслеживания пересылок почтового '
                'оператора «Европочта»: история отправления по трек-номеру '
                'и сохранённые закладки.',
          ),
          _section(
            context,
            'Юридическая информация',
            'Eurotracker — неофициальное приложение. Оно не связано с '
                'ЗАО «Интернет-магазин Евроопт» (оператор сервиса '
                'evropochta.by) и не является его официальным продуктом.\n\n'
                'Название «Европочта» (Evropochta) и сайт evropochta.by '
                'принадлежат ЗАО «Интернет-магазин Евроопт». Они используются '
                'здесь только для идентификации сервиса отслеживания.\n\n'
                'Данные трекинга запрашиваются напрямую с evropochta.by; '
                'приложение не гарантирует их полноту и актуальность.',
          ),
          _section(
            context,
            'Конфиденциальность',
            'Трек-номера, статусы и события хранятся только на этом '
                'устройстве (в закладках). Приложение обращается напрямую '
                'к evropochta.by; собственной серверной инфраструктуры '
                'и аналитики у него нет.',
          ),
          _section(context, 'Разработчик', 'Создатель: fuckyouryan'),
        ],
      ),
    );
  }

  Widget _section(BuildContext context, String title, String body) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: theme.textTheme.titleMedium),
          const SizedBox(height: 8),
          Text(body, style: theme.textTheme.bodyMedium),
        ],
      ),
    );
  }
}
