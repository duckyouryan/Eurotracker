class TrackingEvent {
  final String date;
  final String time;
  final String comment;

  TrackingEvent({
    required this.date,
    required this.time,
    required this.comment,
  });

  factory TrackingEvent.fromJson(Map<String, dynamic> json) => TrackingEvent(
    date: json['date'] as String? ?? '',
    time: json['time'] as String? ?? '',
    comment: json['comment'] as String? ?? '',
  );

  Map<String, dynamic> toJson() => {
    'date': date,
    'time': time,
    'comment': comment,
  };
}

class Parcel {
  final String trackNumber;
  final String lastStatus;
  final DateTime lastChecked;
  final List<TrackingEvent> events;

  Parcel({
    required this.trackNumber,
    required this.lastStatus,
    required this.lastChecked,
    this.events = const [],
  });

  factory Parcel.fromJson(Map<String, dynamic> json) {
    final checked = json['lastChecked'];
    return Parcel(
      trackNumber: json['trackNumber'] as String? ?? '',
      lastStatus: json['lastStatus'] as String? ?? '',
      lastChecked: DateTime.fromMillisecondsSinceEpoch(
        checked is int ? checked : 0,
      ),
      events: [
        for (final e in json['events'] as List? ?? [])
          TrackingEvent.fromJson(e as Map<String, dynamic>),
      ],
    );
  }

  Map<String, dynamic> toJson() => {
    'trackNumber': trackNumber,
    'lastStatus': lastStatus,
    'lastChecked': lastChecked.millisecondsSinceEpoch,
    'events': [for (final e in events) e.toJson()],
  };
}
