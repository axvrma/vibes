try {
  const savedTheme = localStorage.getItem('vibes-theme');
  document.documentElement.classList.add(
    savedTheme === 'dark' ? 'dark' : 'light',
  );
} catch {
  document.documentElement.classList.add('light');
}
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err),
);
