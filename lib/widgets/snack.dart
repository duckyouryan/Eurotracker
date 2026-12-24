import 'package:flutter/material.dart';

const staleMessage =
    'Не удалось обновить. Показаны последние сохранённые данные';

void showSnack(BuildContext context, String message) {
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
}
