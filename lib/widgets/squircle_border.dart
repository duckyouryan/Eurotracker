import 'package:flutter/material.dart';

import 'dart:math' as math;

class SquircleBorder extends InputBorder {
  final Color borderColor;
  final double borderWidth;
  final double smoothness;

  const SquircleBorder({
    this.borderColor = Colors.blue,
    this.borderWidth = 1.5,
    this.smoothness = 0.6,
  });

  @override
  InputBorder copyWith({BorderSide? borderSide}) {
    return SquircleBorder(
      borderColor: borderSide?.color ?? borderColor,
      borderWidth: borderSide?.width ?? borderWidth,
      smoothness: smoothness,
    );
  }

  @override
  EdgeInsetsGeometry get dimensions => EdgeInsets.all(borderWidth);

  @override
  bool get isOutline => true;

  @override
  Path getInnerPath(Rect rect, {TextDirection? textDirection}) {
    return _getSquirclePath(rect.deflate(borderWidth), smoothness);
  }

  @override
  Path getOuterPath(Rect rect, {TextDirection? textDirection}) {
    return _getSquirclePath(rect, smoothness);
  }

  @override
  void paint(
    Canvas canvas,
    Rect rect, {
    double? gapStart,
    double gapExtent = 0.0,
    double gapPercentage = 0.0,
    TextDirection? textDirection,
  }) {
    final paint = Paint()
      ..color = borderColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = borderWidth;

    canvas.drawPath(_getSquirclePath(rect, smoothness), paint);
  }

  Path _getSquirclePath(Rect rect, double smoothness) {
    final path = Path();
    final width = rect.width;
    final height = rect.height;
    final minSize = math.min(width, height);
    final radius = minSize * 0.5;

    // Коэффициент гладкости (чем выше, тем больше похоже на круг)
    final smooth = smoothness.clamp(0.0, 1.0);
    final bezierScale = radius * smooth;

    // Начинаем с верхней левой точки
    path.moveTo(rect.left + radius, rect.top);

    // Верхняя правая дуга
    path.lineTo(rect.right - radius, rect.top);
    path.cubicTo(
      rect.right - radius + bezierScale,
      rect.top,
      rect.right,
      rect.top + radius - bezierScale,
      rect.right,
      rect.top + radius,
    );

    // Правая нижняя дуга
    path.lineTo(rect.right, rect.bottom - radius);
    path.cubicTo(
      rect.right,
      rect.bottom - radius + bezierScale,
      rect.right - radius + bezierScale,
      rect.bottom,
      rect.right - radius,
      rect.bottom,
    );

    // Нижняя левая дуга
    path.lineTo(rect.left + radius, rect.bottom);
    path.cubicTo(
      rect.left + radius - bezierScale,
      rect.bottom,
      rect.left,
      rect.bottom - radius + bezierScale,
      rect.left,
      rect.bottom - radius,
    );

    // Левая верхняя дуга
    path.lineTo(rect.left, rect.top + radius);
    path.cubicTo(
      rect.left,
      rect.top + radius - bezierScale,
      rect.left + radius - bezierScale,
      rect.top,
      rect.left + radius,
      rect.top,
    );

    path.close();
    return path;
  }

  @override
  ShapeBorder scale(double t) => this;
}
