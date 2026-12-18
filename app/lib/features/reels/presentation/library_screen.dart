import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../../../core/config/local_folder_access.dart';
import '../../../core/config/settings_repository.dart';
import '../../../core/widgets/pill_navigation.dart';
import '../data/local_video_repository.dart';
import '../data/server_video_repository.dart';
import '../data/saved_videos_repository.dart';
import '../domain/video_item.dart';
import 'settings_screen.dart';

class LibraryScreen extends StatefulWidget {
  final bool favorites;
  final bool saved;
  const LibraryScreen({super.key, this.favorites = false, this.saved = false});
  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> {
  final _server = ServerVideoRepository();
  final _saved = SavedVideosRepository();
  late final Future<void> _savedReady;
  final _search = TextEditingController();
  List<VideoItem> _videos = [];
  bool _loading = true, _grid = true, _more = false;
  int _page = 1;
  String _collection = 'all', _error = '', _category = '', _tag = '';
  List<Map<String, dynamic>> _categories = [], _tags = [];
  final Map<String, Future<Uri>> _previews = {};
  final Map<String, Future<String?>> _localPreviews = {};
  final Set<String> _saving = {};
  Timer? _debounce;
  int _generation = 0;
  bool get _local => SettingsRepository().isLocalMode;

  @override
  void initState() {
    super.initState();
    _collection = widget.saved
        ? 'saved'
        : widget.favorites
        ? 'favorites'
        : 'all';
    _savedReady = _saved.initialize();
    _load();
    if (!_local) _filters();
  }

  Future<void> _filters() async {
    try {
      final result = await _server.libraryFilters();
      if (mounted) {
        setState(() {
          _categories = result['categories']!;
          _tags = result['tags']!;
        });
      }
    } catch (_) {
      /* Browsing does not depend on filter metadata. */
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  Future<void> _load({bool more = false}) async {
    if (more && _loading) return;
    final gen = ++_generation;
    final page = more ? _page + 1 : 1;
    if (!more) _previews.clear();
    setState(() {
      _loading = true;
      _error = '';
    });
    try {
      await _savedReady;
      final savedReadAt = DateTime.now();
      final pendingSaved = _saved.pendingIds;
      var result = _local
          ? await LocalVideoRepository().getVideos()
          : await _server.getPage(
              page: page,
              filters: {
                'search': _search.text.trim(),
                'collection': _collection,
                if (_category.isNotEmpty) 'categoryId': _category,
                if (_tag.isNotEmpty) 'tagId': _tag,
                'availability': 'available',
              },
            );
      if (!mounted || gen != _generation) return;
      await _saved.reconcile(
        result,
        preserve: pendingSaved,
        requestedAt: savedReadAt,
      );
      if (!_local && _collection == 'saved' && !more) {
        final ids = result.map((v) => v.id).toSet();
        result = [
          ..._saved.cachedSaved().where(
            (v) =>
                !ids.contains(v.id) &&
                (pendingSaved.contains(v.id) ||
                    _saved.pendingIds.contains(v.id) ||
                    _saved.changedSince(v.id, savedReadAt)) &&
                _matches(v),
          ),
          ...result,
        ];
      }
      unawaited(_saved.syncPending());
      result = result
          .where(
            (v) => _local
                ? _matches(v)
                : _collection != 'saved' || _saved.isSaved(v),
          )
          .toList();
      if (!mounted || gen != _generation) return;
      setState(() {
        final ids = more ? _videos.map((v) => v.id).toSet() : <String>{};
        _videos = [
          if (more) ..._videos,
          ...result.where((v) => !ids.contains(v.id)),
        ];
        _page = page;
        _more = !_local && _server.hasMore;
        _loading = false;
      });
    } catch (_) {
      if (!mounted || gen != _generation) return;
      setState(() {
        if (_collection == 'saved' && !_local && !more) {
          _videos = _saved.cachedSaved().where(_matches).toList();
        }
        _error =
            'Couldn’t connect. Saved bookmarks stay on this device; streaming needs a connection.';
        _loading = false;
      });
    }
  }

  bool _matches(VideoItem v) {
    if (!v.title.toLowerCase().contains(_search.text.toLowerCase())) {
      return false;
    }
    if (_category.isNotEmpty && v.category?.id != _category) return false;
    if (_tag.isNotEmpty && !v.tags.any((t) => t.id == _tag)) return false;
    if (_collection == 'saved' && !_saved.isSaved(v)) return false;
    if (_local) {
      final state = Hive.box(
        'videoData',
      ).get('video_${v.id}', defaultValue: <String, dynamic>{});
      if (_collection == 'favorites' && state['liked'] != true) return false;
      if (_collection == 'continue' && (state['progressSeconds'] ?? 0) <= 0) {
        return false;
      }
    }
    return true;
  }

  void _changed() {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () => _load());
  }

  Future<void> _toggleSaved(VideoItem video) async {
    if (_saving.contains(video.id)) return;
    setState(() => _saving.add(video.id));
    final saved = !_saved.isSaved(video);
    try {
      await _saved.setSaved(video, saved);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Bookmark kept on this device. We’ll sync it when you reconnect.',
            ),
          ),
        );
      }
    }
    if (mounted) {
      setState(() {
        _saving.remove(video.id);
        if (_collection == 'saved' && !saved) {
          _videos.removeWhere((v) => v.id == video.id);
        }
      });
    }
  }

  void _navigate(int index) async {
    if (index == 0) {
      Navigator.pop(context);
      return;
    }
    if (index == 2) {
      final destination = await Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const SettingsScreen()),
      );
      if (!mounted) return;
      await _saved.initialize();
      if (destination == 0) {
        _navigate(destination);
      } else {
        _load();
      }
      return;
    }
    // The active Library destination keeps the current collection filter.
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final saved = _collection == 'saved';
    return Scaffold(
      extendBody: true,
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        forceMaterialTransparency: true,
        title: const Text(
          'vibes.',
          style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: -1),
        ),
        actions: [
          IconButton(
            tooltip: _grid ? 'List view' : 'Grid view',
            onPressed: () => setState(() => _grid = !_grid),
            icon: Icon(
              _grid ? Icons.view_list_rounded : Icons.grid_view_rounded,
            ),
          ),
          IconButton(
            tooltip: 'Refresh library',
            onPressed: () => _load(),
            icon: const Icon(Icons.refresh_rounded),
          ),
          const SizedBox(width: 12),
        ],
      ),
      bottomNavigationBar: VibesPillNavigation(
        selectedIndex: 1,
        onSelected: _navigate,
      ),
      body: Builder(
        builder: (contentContext) => Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                theme.colorScheme.primary.withValues(alpha: .08),
                theme.scaffoldBackgroundColor,
                theme.colorScheme.secondary.withValues(alpha: .05),
              ],
            ),
          ),
          child: SafeArea(
            top: false,
            bottom: false,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 1300),
                child: CustomScrollView(
                  slivers: [
                    SliverToBoxAdapter(
                      child: SizedBox(
                        height:
                            kToolbarHeight +
                            MediaQuery.viewPaddingOf(context).top,
                      ),
                    ),
                    SliverToBoxAdapter(child: _header(theme, saved)),
                    if (_error.isNotEmpty)
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 24),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  _error,
                                  style: TextStyle(
                                    color: theme.colorScheme.error,
                                  ),
                                ),
                              ),
                              TextButton(
                                onPressed: () => _load(),
                                child: const Text('Retry'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    if (_loading)
                      const SliverToBoxAdapter(
                        child: LinearProgressIndicator(minHeight: 2),
                      ),
                    if (!_loading && _videos.isEmpty)
                      SliverFillRemaining(
                        hasScrollBody: false,
                        child: _empty(theme, saved),
                      )
                    else if (!_grid)
                      SliverPadding(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        sliver: SliverList.builder(
                          itemCount: _videos.length,
                          itemBuilder: (_, i) => _tile(_videos[i]),
                        ),
                      )
                    else
                      SliverLayoutBuilder(
                        builder: (context, constraints) => SliverPadding(
                          padding: const EdgeInsets.fromLTRB(24, 8, 24, 16),
                          sliver: SliverGrid.builder(
                            gridDelegate:
                                SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount:
                                      (constraints.crossAxisExtent / 210)
                                          .floor()
                                          .clamp(2, 6),
                                  childAspectRatio: .66,
                                  crossAxisSpacing: 14,
                                  mainAxisSpacing: 14,
                                ),
                            itemCount: _videos.length,
                            itemBuilder: (_, i) => _card(_videos[i]),
                          ),
                        ),
                      ),
                    if (_more)
                      SliverToBoxAdapter(
                        child: Center(
                          child: TextButton(
                            onPressed: _loading
                                ? null
                                : () => _load(more: true),
                            child: const Text('Discover more'),
                          ),
                        ),
                      ),
                    SliverToBoxAdapter(
                      child: SizedBox(
                        height:
                            MediaQuery.paddingOf(contentContext).bottom + 16,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _header(ThemeData theme, bool saved) => Padding(
    padding: const EdgeInsets.fromLTRB(24, 20, 24, 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          saved ? 'THE GOOD ONES, KEPT CLOSE' : 'YOUR PRIVATE VIDEO UNIVERSE',
          style: TextStyle(
            fontSize: 10,
            letterSpacing: 2,
            fontWeight: FontWeight.w700,
            color: theme.colorScheme.primary,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          saved ? 'Saved for a moment.' : 'Find your next vibe.',
          style: const TextStyle(
            fontSize: 30,
            fontWeight: FontWeight.w700,
            letterSpacing: -1.2,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          saved
              ? 'All the videos you want to come back to.'
              : 'A little discovery. A collection that’s entirely yours.',
          style: TextStyle(color: theme.colorScheme.onSurfaceVariant),
        ),
        const SizedBox(height: 20),
        TextField(
          controller: _search,
          onChanged: (_) => _changed(),
          decoration: const InputDecoration(
            hintText: 'Search your collection',
            prefixIcon: Icon(Icons.search_rounded),
          ),
        ),
        const SizedBox(height: 14),
        VibesCollectionTabs(
          tabs: {
            'all': 'All videos',
            'saved': 'Saved',
            'favorites': 'Favorites',
            'continue': 'Continue watching',
          },
          selected: _collection,
          onSelected: (value) {
            setState(() => _collection = value);
            _load();
          },
        ),
        if (!_local && (_categories.isNotEmpty || _tags.isNotEmpty))
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                DropdownButton<String>(
                  value: _category,
                  underline: const SizedBox(),
                  items: [
                    const DropdownMenuItem(
                      value: '',
                      child: Text('All categories'),
                    ),
                    for (final cat in _categories)
                      DropdownMenuItem(
                        value: cat['id'] as String,
                        child: Text(cat['name']),
                      ),
                  ],
                  onChanged: (v) {
                    setState(() => _category = v ?? '');
                    _load();
                  },
                ),
                const SizedBox(width: 24),
                DropdownButton<String>(
                  value: _tag,
                  underline: const SizedBox(),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('All tags')),
                    for (final tag in _tags)
                      DropdownMenuItem(
                        value: tag['id'] as String,
                        child: Text(tag['name']),
                      ),
                  ],
                  onChanged: (v) {
                    setState(() => _tag = v ?? '');
                    _load();
                  },
                ),
              ],
            ),
          ),
      ],
    ),
  );

  Widget _empty(ThemeData theme, bool saved) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            saved
                ? Icons.bookmark_border_rounded
                : Icons.video_library_outlined,
            size: 48,
            color: theme.colorScheme.primary,
          ),
          const SizedBox(height: 16),
          Text(
            saved
                ? 'Keep something good.'
                : 'Your next discovery is on its way.',
            style: theme.textTheme.titleLarge,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Text(
            saved
                ? 'Tap the bookmark on a video to keep it here.\nSaved videos stream online; use Download to watch offline.'
                : 'Try a different search or add videos to your library.',
            textAlign: TextAlign.center,
          ),
        ],
      ),
    ),
  );

  Widget _bookmark(VideoItem v) => IconButton.filledTonal(
    tooltip: _saved.isSaved(v) ? 'Remove from Saved' : 'Save video',
    onPressed: _saving.contains(v.id) ? null : () => _toggleSaved(v),
    icon: Icon(
      _saved.isSaved(v)
          ? Icons.bookmark_rounded
          : Icons.bookmark_border_rounded,
      size: 21,
    ),
  );
  Widget _card(VideoItem v) => Card(
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: () => Navigator.pop(context, v),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: Stack(
              fit: StackFit.expand,
              children: [
                _preview(v),
                Positioned(top: 8, right: 8, child: _bookmark(v)),
                Positioned(
                  bottom: 10,
                  left: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xAA19171B),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Icon(
                      Icons.play_arrow_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  v.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 5),
                Text(
                  _local
                      ? 'On this device'
                      : v.category?.name ?? 'Your collection',
                  style: Theme.of(context).textTheme.labelSmall,
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
  Widget _tile(VideoItem v) => Card(
    child: ListTile(
      contentPadding: const EdgeInsets.all(10),
      leading: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: SizedBox(width: 72, height: 64, child: _preview(v)),
      ),
      title: Text(v.title, maxLines: 2, overflow: TextOverflow.ellipsis),
      subtitle: Text('${(v.sizeBytes / 1e6).toStringAsFixed(1)} MB'),
      trailing: _bookmark(v),
      onTap: () => Navigator.pop(context, v),
    ),
  );
  Widget _placeholder() => Container(
    color: Theme.of(context).colorScheme.surfaceContainerHighest,
    child: Center(
      child: Icon(
        Icons.movie_outlined,
        size: 36,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
    ),
  );
  Widget _preview(VideoItem v) {
    if (_local) {
      return FutureBuilder<String?>(
        future: _localPreviews.putIfAbsent(
          v.id,
          () => LocalFolderAccess.thumbnail(v.id, v.streamUrl),
        ),
        builder: (_, snapshot) => snapshot.data != null
            ? Image.file(
                File(snapshot.data!),
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => _placeholder(),
              )
            : _placeholder(),
      );
    }
    return FutureBuilder<Uri>(
      future: _previews.putIfAbsent(
        v.id,
        () => _server.mediaUri(v, 'thumbnail'),
      ),
      builder: (_, snapshot) => snapshot.hasData
          ? Image.network(
              snapshot.data.toString(),
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => _placeholder(),
            )
          : _placeholder(),
    );
  }
}
