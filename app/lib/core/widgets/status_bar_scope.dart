import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Keep the status bar hidden, including after returning from a keyboard or picker.
class StatusBarScope extends StatefulWidget {
  final Widget child;
  const StatusBarScope({super.key, required this.child});
  @override
  State<StatusBarScope> createState() => _StatusBarScopeState();
}

class _StatusBarScopeState extends State<StatusBarScope>
    with WidgetsBindingObserver {
  static const _channel = MethodChannel('vibes/display');
  Timer? _restore;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_hide());
  }

  Future<void> _hide() async {
    if (kIsWeb) return;
    if (defaultTargetPlatform == TargetPlatform.android) {
      await _channel.invokeMethod<void>('hideStatusBar');
    } else if (defaultTargetPlatform == TargetPlatform.iOS) {
      await SystemChrome.setEnabledSystemUIMode(
        SystemUiMode.manual,
        overlays: [SystemUiOverlay.bottom],
      );
    }
  }

  void _scheduleRestore() {
    _restore?.cancel();
    _restore = Timer(const Duration(milliseconds: 1100), () {
      if (mounted) unawaited(_hide());
    });
  }

  @override
  void didChangeMetrics() => _scheduleRestore();
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _scheduleRestore();
  }

  @override
  void dispose() {
    _restore?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
