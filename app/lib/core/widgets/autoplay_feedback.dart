import 'package:flutter/material.dart';

/// A brief, nonblocking full-screen acknowledgement of continuous-play changes.
class AutoplayFeedback extends StatefulWidget {
  final bool enabled;
  final VoidCallback onFinished;
  const AutoplayFeedback({
    super.key,
    required this.enabled,
    required this.onFinished,
  });
  @override
  State<AutoplayFeedback> createState() => _AutoplayFeedbackState();
}

class _AutoplayFeedbackState extends State<AutoplayFeedback>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller =
      AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 1500),
      )..addStatusListener((status) {
        if (status == AnimationStatus.completed && mounted) widget.onFinished();
      });
  late final Animation<double> _opacity = TweenSequence<double>([
    TweenSequenceItem(
      tween: Tween(
        begin: 0.0,
        end: 1.0,
      ).chain(CurveTween(curve: Curves.easeOut)),
      weight: 15,
    ),
    TweenSequenceItem(tween: ConstantTween(1.0), weight: 60),
    TweenSequenceItem(tween: Tween(begin: 1.0, end: 0.0), weight: 25),
  ]).animate(_controller);
  bool _started = false;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      if (MediaQuery.disableAnimationsOf(context)) {
        _controller.duration = const Duration(milliseconds: 900);
      }
      _controller.forward();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Material(
      type: MaterialType.transparency,
      child: FadeTransition(
        opacity: _opacity,
        child: DecoratedBox(
          decoration: BoxDecoration(
            gradient: RadialGradient(
              radius: 1.2,
              colors: [
                const Color(0xFF412838).withValues(alpha: .94),
                Colors.black.withValues(alpha: .82),
              ],
            ),
          ),
          child: Center(
            child: AnimatedBuilder(
              animation: _controller,
              builder: (context, child) => Transform.scale(
                scale: MediaQuery.disableAnimationsOf(context)
                    ? 1
                    : .8 +
                          .2 *
                              Curves.easeOutCubic.transform(
                                (_controller.value / .25).clamp(0.0, 1.0),
                              ),
                child: child,
              ),
              child: Semantics(
                liveRegion: true,
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(32),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: .12),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: .24),
                          ),
                        ),
                        child: Icon(
                          widget.enabled
                              ? Icons.play_circle_fill_rounded
                              : Icons.pause_circle_filled_rounded,
                          color: const Color(0xFFFFB7CE),
                          size: 80,
                        ),
                      ),
                      const SizedBox(height: 28),
                      Text(
                        widget.enabled ? 'Autoplay on' : 'Autoplay off',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 32,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -1,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        widget.enabled
                            ? 'Your next video will play automatically.'
                            : 'Stay with this video until you’re ready.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 15,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
