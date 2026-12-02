import { Component, inject, signal, computed, effect, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { SignalRService } from './core/services/signalr.service';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, LoadingSpinnerComponent],
  template: `
    <div class="app">
      <header class="app-header" [class.scrolled]="scrolled()">
        <div class="header-container">
          <a routerLink="/auctions" class="logo" aria-label="Auction System Home">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 12V7H5V19H16V12"></path>
              <line x1="3" y1="5" x2="9" y2="11"></line>
              <line x1="15" y1="19" x2="21" y2="13"></line>
            </svg>
            <span class="logo-text">AuctionHub</span>
          </a>

          <nav class="main-nav" aria-label="Main navigation">
            <a routerLink="/auctions" routerLinkActive="active" class="nav-link">Auctions</a>
            @if (authService.isAuthenticated()) {
              <a routerLink="/my-auctions" routerLinkActive="active" class="nav-link">My Auctions</a>
              <a routerLink="/my-bids" routerLinkActive="active" class="nav-link">My Bids</a>
            }
          </nav>

          <div class="header-actions">
            @if (signalR.isConnected()) {
              <span class="connection-indicator" title="Real-time connected">
                <span class="dot"></span>
                Live
              </span>
            } @else {
              <span class="connection-indicator disconnected" title="Real-time disconnected">
                <span class="dot"></span>
                Offline
              </span>
            }

            @if (!authService.isAuthenticated()) {
              <a routerLink="/login" class="btn btn-ghost">Sign In</a>
              <a routerLink="/register" class="btn btn-primary">Get Started</a>
            } @else {
              <div class="user-menu">
                <button class="user-avatar" (click)="toggleUserMenu()" aria-expanded="userMenuOpen()" aria-haspopup="true">
                  <span class="avatar-text">{{ getInitials() }}</span>
                </button>
                @if (userMenuOpen()) {
                  <div class="user-dropdown" (clickoutside)="closeUserMenu()">
                    <div class="user-info">
                      <span class="user-name">{{ authService.user()?.name }}</span>
                      <span class="user-email">{{ authService.user()?.email }}</span>
                    </div>
                    <a routerLink="/profile" class="dropdown-item" (click)="closeUserMenu()">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                      Profile
                    </a>
                    <a routerLink="/my-auctions" class="dropdown-item" (click)="closeUserMenu()">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      </svg>
                      My Auctions
                    </a>
                    <a routerLink="/my-bids" class="dropdown-item" (click)="closeUserMenu()">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                      </svg>
                      My Bids
                    </a>
                    <hr class="dropdown-divider">
                    <button class="dropdown-item danger" (click)="logout()">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                      </svg>
                      Sign Out
                    </button>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </header>

      <main class="app-main">
        <router-outlet />
      </main>

      <footer class="app-footer">
        <div class="footer-container">
          <p>&copy; {{ currentYear }} AuctionHub. All rights reserved.</p>
          <nav class="footer-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Contact</a>
          </nav>
        </div>
      </footer>

      @if (signalR.connectionState().status === 'reconnecting') {
        <div class="reconnecting-banner">
          <app-loading-spinner [inline]="true" [size]="16" message="Reconnecting..." />
        </div>
      }
    </div>
  `,
  styles: [`
    .app {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .app-header {
      position: sticky;
      top: 0;
      z-index: var(--z-sticky);
      background: var(--color-bg-primary);
      border-bottom: 1px solid var(--color-border-primary);
      transition: box-shadow var(--transition-normal), background-color var(--transition-normal);
    }

    .app-header.scrolled {
      box-shadow: var(--shadow-md);
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(8px);
    }

    @media (prefers-color-scheme: dark) {
      .app-header.scrolled {
        background: rgba(10, 10, 10, 0.95);
      }
    }

    .header-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: var(--space-4) var(--space-6);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-6);
    }

    .logo {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      text-decoration: none;
      color: var(--color-text-primary);
    }

    .logo:hover {
      color: var(--color-primary);
      text-decoration: none;
    }

    .logo-text {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
    }

    .main-nav {
      display: flex;
      gap: var(--space-1);
    }

    .nav-link {
      padding: var(--space-2) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      border-radius: var(--radius-md);
      transition: all var(--transition-fast);
    }

    .nav-link:hover {
      color: var(--color-primary);
      background: var(--color-primary-light);
    }

    .nav-link.active {
      color: var(--color-primary);
      background: var(--color-primary-light);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .connection-indicator {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-full);
      background: var(--color-success-100);
      color: var(--color-success-700);
    }

    .connection-indicator .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--color-success-500);
      animation: pulse 2s infinite;
    }

    .connection-indicator.disconnected {
      background: var(--color-neutral-200);
      color: var(--color-neutral-600);
    }

    .connection-indicator.disconnected .dot {
      background: var(--color-neutral-400);
      animation: none;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius-md);
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover {
      background-color: var(--color-primary-hover);
    }

    .btn-ghost {
      background: transparent;
      color: var(--color-text-secondary);
    }

    .btn-ghost:hover {
      color: var(--color-text-primary);
      background: var(--color-bg-tertiary);
    }

    .user-menu {
      position: relative;
    }

    .user-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      background: var(--color-primary);
      color: white;
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
      border: none;
      cursor: pointer;
      transition: transform var(--transition-fast);
    }

    .user-avatar:hover {
      transform: scale(1.05);
    }

    .user-dropdown {
      position: absolute;
      top: calc(100% + var(--space-2));
      right: 0;
      min-width: 220px;
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      overflow: hidden;
      z-index: var(--z-dropdown);
      animation: dropdownIn 0.15s ease;
    }

    @keyframes dropdownIn {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .user-info {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--color-border-primary);
    }

    .user-name {
      display: block;
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
    }

    .user-email {
      display: block;
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      width: 100%;
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-sm);
      color: var(--color-text-primary);
      background: none;
      border: none;
      text-align: left;
      cursor: pointer;
      transition: background var(--transition-fast);
      text-decoration: none;
    }

    .dropdown-item:hover {
      background: var(--color-bg-secondary);
    }

    .dropdown-item.danger {
      color: var(--color-error-600);
    }

    .dropdown-item.danger:hover {
      background: var(--color-error-50);
    }

    .dropdown-divider {
      margin: 0;
      border: none;
      border-top: 1px solid var(--color-border-primary);
    }

    .app-main {
      flex: 1;
      width: 100%;
    }

    .app-footer {
      padding: var(--space-6);
      border-top: 1px solid var(--color-border-primary);
      background: var(--color-bg-secondary);
    }

    .footer-container {
      max-width: 1400px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .footer-links {
      display: flex;
      gap: var(--space-6);
    }

    .footer-links a {
      color: var(--color-text-secondary);
    }

    .footer-links a:hover {
      color: var(--color-primary);
    }

    .reconnecting-banner {
      position: fixed;
      bottom: var(--space-4);
      left: 50%;
      transform: translateX(-50%);
      padding: var(--space-3) var(--space-5);
      background: var(--color-warning-100);
      border: 1px solid var(--color-warning-300);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      z-index: var(--z-toast);
      animation: slideUp 0.3s ease;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateX(-50%) translateY(20px); }
      to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }

    @media (max-width: 768px) {
      .header-container {
        padding: var(--space-3) var(--space-4);
      }

      .main-nav {
        display: none;
      }

      .logo-text {
        display: none;
      }

      .footer-container {
        flex-direction: column;
        gap: var(--space-3);
        text-align: center;
      }
    }
  `]
})
export class AppComponent implements OnInit {
  authService = inject(AuthService);
  signalR = inject(SignalRService);
  private router = inject(Router);

  scrolled = signal(false);
  userMenuOpen = signal(false);
  currentYear = new Date().getFullYear();

  ngOnInit(): void {
    // Initialize SignalR connection
    this.signalR.start().catch(console.error);

    // Listen for scroll
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  private onScroll = (): void => {
    this.scrolled.set(window.scrollY > 10);
  };

  getInitials(): string {
    const user = this.authService.user();
    if (!user?.name) return '?';
    return user.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update(v => !v);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
    this.closeUserMenu();
  }

  // Cleanup
  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    this.signalR.stop().catch(console.error);
  }
}

// Click outside directive (simplified - in real app use CDK or custom directive)
// For now we'll handle it in the component
// This is a placeholder - real implementation would use a directive
interface HTMLElementEventMap {
  clickoutside: Event;
}