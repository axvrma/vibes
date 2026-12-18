import 'package:flutter/material.dart';

/// The same dark capsule and light active segment across every app destination.
class VibesPillNavigation extends StatelessWidget {
  final int selectedIndex;
  final ValueChanged<int> onSelected;
  const VibesPillNavigation({
    super.key,
    required this.selectedIndex,
    required this.onSelected,
  });
  static const labels = ['Watch', 'Library', 'Settings'];
  static const icons = [
    Icons.play_circle_outline,
    Icons.grid_view_rounded,
    Icons.tune_rounded,
  ];

  /// Match the top of the watching surface to the space beneath the capsule.
  static double edgeInsetOf(BuildContext context) =>
      MediaQuery.viewPaddingOf(context).bottom.clamp(16.0, 48.0);

  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    minimum: const EdgeInsets.fromLTRB(20, 12, 20, 16),
    child: Center(
      heightFactor: 1,
      child: Container(
        constraints: const BoxConstraints(maxWidth: 440),
        padding: const EdgeInsets.all(7),
        decoration: BoxDecoration(
          color: const Color(0xFF19171B),
          borderRadius: BorderRadius.circular(40),
          border: Border.all(color: Colors.white.withValues(alpha: .14)),
          boxShadow: const [
            BoxShadow(
              color: Color(0x26000000),
              blurRadius: 28,
              offset: Offset(0, 8),
            ),
          ],
        ),
        child: Row(
          children: [
            for (var i = 0; i < labels.length; i++)
              Expanded(
                child: Semantics(
                  selected: selectedIndex == i,
                  child: Tooltip(
                    message: labels[i],
                    excludeFromSemantics: true,
                    child: Material(
                      color: selectedIndex == i
                          ? const Color(0xFFFFF8FB)
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(32),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(32),
                        onTap: () => onSelected(i),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                icons[i],
                                size: 22,
                                color: selectedIndex == i
                                    ? const Color(0xFF211725)
                                    : const Color(0xFFD9D1D8),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                labels[i],
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: selectedIndex == i
                                      ? const Color(0xFF211725)
                                      : const Color(0xFFD9D1D8),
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
          ],
        ),
      ),
    ),
  );
}

class VibesCollectionTabs extends StatelessWidget {
  final Map<String, String> tabs;
  final String selected;
  final ValueChanged<String> onSelected;
  const VibesCollectionTabs({
    super.key,
    required this.tabs,
    required this.selected,
    required this.onSelected,
  });
  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    scrollDirection: Axis.horizontal,
    child: Container(
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(
        color: Theme.of(
          context,
        ).colorScheme.surfaceContainerHighest.withValues(alpha: .7),
        borderRadius: BorderRadius.circular(40),
      ),
      child: Row(
        children: tabs.entries
            .map(
              (entry) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: TextButton(
                  style: TextButton.styleFrom(
                    minimumSize: const Size(48, 44),
                    padding: const EdgeInsets.symmetric(horizontal: 18),
                    foregroundColor: selected == entry.key
                        ? const Color(0xFFFFF8FB)
                        : Theme.of(context).colorScheme.onSurface,
                    backgroundColor: selected == entry.key
                        ? const Color(0xFF211C23)
                        : Colors.transparent,
                    shape: const StadiumBorder(),
                  ),
                  onPressed: () => onSelected(entry.key),
                  child: Semantics(
                    selected: selected == entry.key,
                    child: Text(entry.value),
                  ),
                ),
              ),
            )
            .toList(),
      ),
    ),
  );
}
