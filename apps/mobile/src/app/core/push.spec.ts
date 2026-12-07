import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from './api';
import { Push, PUSH_ENABLED } from './push';

describe('Push', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: 'http://api' },
        { provide: PUSH_ENABLED, useValue: true },
      ],
    });
  });

  it('ne fait rien hors téléphone : les rappels locaux restent actifs', async () => {
    const push = TestBed.inject(Push);
    await expect(push.start()).resolves.toBe(false);
    expect(push.active()).toBe(false);
    await push.stop();
    TestBed.inject(HttpTestingController).verify();
  });
});
