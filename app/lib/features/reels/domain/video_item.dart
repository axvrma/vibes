import 'category_item.dart';
import 'video_state.dart';

class VideoTag {
  final String id;
  final String name;
  final String color;

  VideoTag({required this.id, required this.name, required this.color});

  factory VideoTag.fromJson(Map<String, dynamic> json) {
    return VideoTag(id: json['id'], name: json['name'], color: json['color']);
  }
}

class VideoItem {
  final String id;
  final String title;
  final Uri streamUrl;
  final Uri thumbnailUrl;
  final String? localPath;
  final List<VideoTag> tags;
  final double? durationSeconds;
  final int sizeBytes;
  final CategoryItem? category;
  final VideoState? initialState;
  final String sourceType;
  final String availability;

  VideoItem({
    required this.id,
    required this.title,
    required this.streamUrl,
    required this.thumbnailUrl,
    this.localPath,
    required this.tags,
    this.durationSeconds,
    required this.sizeBytes,
    this.category,
    this.initialState,
    this.sourceType = 'upload',
    this.availability = 'available',
  });

  factory VideoItem.fromJson(Map<String, dynamic> json, String baseUrl) {
    return VideoItem(
      initialState: json['state'] is Map
          ? VideoState(
              videoId: json['id'],
              liked: json['state']['liked'] == 1,
              saved: json['state']['saved'] == 1,
              note: json['state']['note'] ?? '',
              progressSeconds: (json['state']['progress_seconds'] ?? 0)
                  .toDouble(),
              updatedAt:
                  DateTime.tryParse(json['state']['updated_at'] ?? '') ??
                  DateTime.now(),
            )
          : null,
      sourceType: json['sourceType'] ?? 'upload',
      availability: json['availability'] ?? 'available',
      id: json['id'],
      title: json['title'],
      // Strip out the prefix if any and append correctly
      streamUrl: Uri.parse(baseUrl).resolve(json['streamUrl']),
      thumbnailUrl: Uri.parse(baseUrl).resolve(json['thumbnailUrl']),
      tags: (json['tags'] as List? ?? [])
          .map((t) => VideoTag.fromJson(Map<String, dynamic>.from(t)))
          .toList(),
      durationSeconds: json['durationSeconds']?.toDouble(),
      sizeBytes: json['sizeBytes'] ?? 0,
      category: json['category'] != null
          ? CategoryItem.fromJson(Map<String, dynamic>.from(json['category']))
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'streamUrl': streamUrl.toString(),
    'thumbnailUrl': thumbnailUrl.toString(),
    'sizeBytes': sizeBytes,
    'durationSeconds': durationSeconds,
    'sourceType': sourceType,
    'availability': availability,
    if (category != null)
      'category': {
        'id': category!.id,
        'name': category!.name,
        'slug': category!.slug,
        'color': category!.color,
      },
    'tags': tags
        .map((t) => {'id': t.id, 'name': t.name, 'color': t.color})
        .toList(),
    'state': {
      'liked': initialState?.liked == true ? 1 : 0,
      'saved': initialState?.saved == true ? 1 : 0,
      'note': initialState?.note ?? '',
      'progress_seconds': initialState?.progressSeconds ?? 0,
    },
  };

  VideoItem copyWith({String? localPath}) {
    return VideoItem(
      id: id,
      title: title,
      streamUrl: streamUrl,
      thumbnailUrl: thumbnailUrl,
      localPath: localPath ?? this.localPath,
      tags: tags,
      durationSeconds: durationSeconds,
      sizeBytes: sizeBytes,
      category: category,
      initialState: initialState,
      sourceType: sourceType,
      availability: availability,
    );
  }
}
