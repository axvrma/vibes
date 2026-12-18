import { TestBed } from '@angular/core/testing';
import {
  SwUpdate,
  VersionEvent,
  UnrecoverableStateEvent,
} from '@angular/service-worker';
import { Subject } from 'rxjs';
import { PwaService } from './pwa.service';

describe('PWA lifecycle', () => {
  let service: PwaService;
  let versions: Subject<VersionEvent>;
  let recovery: Subject<UnrecoverableStateEvent>;
  beforeEach(() => {
    versions = new Subject();
    recovery = new Subject();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: true,
            versionUpdates: versions,
            unrecoverable: recovery,
            checkForUpdate: jasmine.createSpy().and.resolveTo(false),
          },
        },
      ],
    });
    service = TestBed.inject(PwaService);
  });
  it('responds to connectivity changes without inventing a server connection', () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.online()).toBeFalse();
    window.dispatchEvent(new Event('online'));
    expect(service.online()).toBeTrue();
  });
  it('offers installation only after the browser supplies a prompt', async () => {
    expect(service.canInstall()).toBeFalse();
    const prompt = jasmine.createSpy().and.resolveTo();
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBeTrue();
    expect(service.canInstall()).toBeTrue();
    await service.install();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(service.canInstall()).toBeFalse();
    expect(service.installed()).toBeFalse();
    await service.install();
    expect(prompt).toHaveBeenCalledTimes(1);
  });
  it('handles installation failures with a useful recovery message', async () => {
    const event = new Event('beforeinstallprompt');
    Object.assign(event, {
      prompt: () => Promise.reject(new Error('Unavailable')),
    });
    window.dispatchEvent(event);
    await service.install();
    expect(service.installError()).toContain('browser’s menu');
    expect(service.installing()).toBeFalse();
  });
  it('recognizes installation and clears the browser prompt', () => {
    window.dispatchEvent(new Event('appinstalled'));
    expect(service.installed()).toBeTrue();
    expect(service.canInstall()).toBeFalse();
  });
  it('offers an update without automatically reloading unsaved work', () => {
    versions.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'old' },
      latestVersion: { hash: 'new' },
    });
    expect(service.updateReady()).toBeTrue();
    expect(service.recoveryNeeded()).toBeFalse();
    recovery.next({
      type: 'UNRECOVERABLE_STATE',
      reason: 'Missing cached chunk',
    });
    expect(service.recoveryNeeded()).toBeTrue();
  });
});
