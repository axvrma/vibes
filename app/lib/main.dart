import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:hive_flutter/hive_flutter.dart';
import 'core/config/settings_repository.dart';
import 'core/config/brand_tokens.dart';
import 'core/widgets/status_bar_scope.dart';
import 'features/auth/data/auth_repository.dart';
import 'features/auth/presentation/login_screen.dart';
import 'features/auth/presentation/welcome_screen.dart';
import 'features/auth/presentation/mode_selection_screen.dart';
import 'features/reels/presentation/video_feed_screen.dart';
import 'package:media_kit/media_kit.dart';
import 'core/services/audio_handler.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  MediaKit.ensureInitialized();
  if (!kIsWeb) {
    await initAudioService();
  }
  await Hive.initFlutter();
  await Hive.openBox('videoData');
  await Hive.openBox('settingsData');

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: Color(0xFF151016),
    ),
  );

  runApp(const VibesApp());
}

class VibesApp extends StatelessWidget {
  const VibesApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: Hive.box(
        'settingsData',
      ).listenable(keys: [SettingsRepository.keyIsDarkMode]),
      builder: (context, box, child) {
        final isDarkMode = box.get(
          SettingsRepository.keyIsDarkMode,
          defaultValue: false,
        );
        return MaterialApp(
          title: 'Vibes',
          debugShowCheckedModeBanner: false,
          themeMode: isDarkMode ? ThemeMode.dark : ThemeMode.light,
          theme: _theme(Brightness.light),
          darkTheme: _theme(Brightness.dark),
          builder: (context, child) => AnnotatedRegion<SystemUiOverlayStyle>(
            value: SystemUiOverlayStyle(
              statusBarColor: Colors.transparent,
              statusBarIconBrightness: isDarkMode
                  ? Brightness.light
                  : Brightness.dark,
              statusBarBrightness: isDarkMode
                  ? Brightness.dark
                  : Brightness.light,
              systemNavigationBarColor: isDarkMode
                  ? VibesTokens.darkBackground
                  : VibesTokens.lightBackground,
              systemNavigationBarIconBrightness: isDarkMode
                  ? Brightness.light
                  : Brightness.dark,
            ),
            child: StatusBarScope(child: child!),
          ),
          home: const InitialRouteWidget(),
        );
      },
    );
  }
}

ThemeData _theme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: dark ? VibesTokens.darkPrimary : VibesTokens.lightPrimary,
    brightness: brightness,
    surface: dark ? VibesTokens.darkSurface : VibesTokens.lightSurface,
  );
  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme.copyWith(
      onPrimary: dark ? VibesTokens.lightText : Colors.white,
      primary: dark ? VibesTokens.darkPrimary : VibesTokens.lightPrimary,
      secondary: dark ? VibesTokens.darkSecondary : VibesTokens.lightSecondary,
      surfaceContainerHighest: dark
          ? VibesTokens.darkElevated
          : VibesTokens.lightElevated,
      outlineVariant: dark ? VibesTokens.darkBorder : VibesTokens.lightBorder,
      onSurfaceVariant: dark ? VibesTokens.darkMuted : VibesTokens.lightMuted,
    ),
    fontFamily: 'Inter',
    scaffoldBackgroundColor: dark
        ? VibesTokens.darkBackground
        : VibesTokens.lightBackground,
    visualDensity: VisualDensity.standard,
    appBarTheme: AppBarTheme(
      backgroundColor: dark
          ? VibesTokens.darkBackground
          : VibesTokens.lightBackground,
      surfaceTintColor: Colors.transparent,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: dark ? VibesTokens.darkSurface : VibesTokens.lightSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: BorderSide(
          color: dark ? VibesTokens.darkBorder : VibesTokens.lightBorder,
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: dark ? VibesTokens.darkSurface : VibesTokens.lightSurface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(28),
        borderSide: BorderSide(color: scheme.outlineVariant),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(28),
        borderSide: BorderSide(
          color: dark ? VibesTokens.darkBorder : VibesTokens.lightBorder,
        ),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(48, 48),
        shape: const StadiumBorder(),
      ),
    ),
  );
}

class InitialRouteWidget extends StatefulWidget {
  const InitialRouteWidget({super.key});

  @override
  State<InitialRouteWidget> createState() => _InitialRouteWidgetState();
}

class _InitialRouteWidgetState extends State<InitialRouteWidget> {
  final _settings = SettingsRepository();
  final _authRepo = AuthRepository();

  @override
  Widget build(BuildContext context) {
    if (!_settings.hasSeenWelcome) {
      return const WelcomeScreen();
    }

    if (!_settings.hasSelectedMode) {
      return const ModeSelectionScreen();
    }

    if (_settings.isLocalMode) {
      return const VideoFeedScreen();
    }
    if (_settings.serverUrl.isEmpty) return const ModeSelectionScreen();

    return FutureBuilder<bool>(
      future: _authRepo.isLoggedIn(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }
        if (snapshot.hasData && snapshot.data == true) {
          return const VideoFeedScreen();
        }
        return const LoginScreen();
      },
    );
  }
}
