import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, LoadingSpinnerComponent, ErrorDisplayComponent],
  template: `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <a routerLink="/" class="logo">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12V7H5V19H16V12"></path>
                <line x1="3" y1="5" x2="9" y2="11"></line>
                <line x1="15" y1="19" x2="21" y2="13"></line>
              </svg>
              <span>AuctionHub</span>
            </a>
            <h1>Create Account</h1>
            <p>Join AuctionHub and start bidding today</p>
          </div>

          @if (loading()) {
            <app-loading-spinner [show]="true" message="Creating account..." />
          } @else {
            <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="auth-form">
              @if (error()) {
                <app-error-display
                  [error]="error()"
                  [showRetry]="false"
                  [dismissible]="true"
                  (dismiss)="clearError()"
                />
              }

              <div class="form-field">
                <label for="name">Full Name</label>
                <input
                  type="text"
                  id="name"
                  formControlName="name"
                  class="form-input"
                  placeholder="John Doe"
                  autocomplete="name"
                  [class.error]="nameField.invalid && nameField.touched"
                >
                @if (nameField.invalid && nameField.touched) {
                  <span class="field-error">Name is required (2-100 characters)</span>
                }
              </div>

              <div class="form-field">
                <label for="email">Email</label>
                <input
                  type="email"
                  id="email"
                  formControlName="email"
                  class="form-input"
                  placeholder="you@example.com"
                  autocomplete="email"
                  [class.error]="emailField.invalid && emailField.touched"
                >
                @if (emailField.invalid && emailField.touched) {
                  <span class="field-error">
                    @if (emailField.errors?.['required']) { Email is required }
                    @else if (emailField.errors?.['email']) { Enter a valid email }
                  </span>
                }
              </div>

              <div class="form-field">
                <label for="password">Password</label>
                <div class="password-input">
                  <input
                    [type]="showPassword() ? 'text' : 'password'"
                    id="password"
                    formControlName="password"
                    class="form-input"
                    placeholder="••••••••"
                    autocomplete="new-password"
                    [class.error]="passwordField.invalid && passwordField.touched"
                  >
                  <button
                    type="button"
                    class="password-toggle"
                    (click)="togglePassword()"
                    [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      @if (showPassword()) {
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      } @else {
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      }
                    </svg>
                  </button>
                </div>
                @if (passwordField.invalid && passwordField.touched) {
                  <span class="field-error">
                    @if (passwordField.errors?.['required']) { Password is required }
                    @else if (passwordField.errors?.['minlength']) { Password must be at least 8 characters }
                  </span>
                }
                @if (passwordField.value && !passwordField.errors) {
                  <div class="password-strength" [class]="passwordStrengthClass()">
                    <div class="strength-bar">
                      <div class="strength-fill" [style.width.%]="passwordStrength() * 25"></div>
                    </div>
                    <span class="strength-text">{{ passwordStrengthLabel() }}</span>
                  </div>
                }
              </div>

              <div class="form-field">
                <label for="confirmPassword">Confirm Password</label>
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  id="confirmPassword"
                  formControlName="confirmPassword"
                  class="form-input"
                  placeholder="••••••••"
                  autocomplete="new-password"
                  [class.error]="confirmPasswordField.invalid && confirmPasswordField.touched"
                >
                @if (confirmPasswordField.invalid && confirmPasswordField.touched) {
                  <span class="field-error">
                    @if (confirmPasswordField.errors?.['required']) { Please confirm your password }
                    @else if (confirmPasswordField.errors?.['mismatch']) { Passwords do not match }
                  </span>
                }
              </div>

              <div class="form-options">
                <label class="checkbox-label">
                  <input type="checkbox" formControlName="terms" class="checkbox" required>
                  <span class="checkbox-custom"></span>
                  <span>I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a></span>
                </label>
              </div>

              <button type="submit" class="btn btn-primary btn-block" [disabled]="registerForm.invalid || loading()">
                @if (loading()) {
                  <app-loading-spinner [inline]="true" [size]="20" />
                } @else {
                  Create Account
                }
              </button>
            </form>

            <div class="auth-footer">
              <p>Already have an account? <a routerLink="/login">Sign in</a></p>
            </div>
          }
        </div>

        <div class="auth-illustration" aria-hidden="true">
          <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="200" cy="200" r="180" stroke="var(--color-primary-light)" stroke-width="2" stroke-dasharray="10,20"/>
            <path d="M200 80V200L280 260" stroke="var(--color-primary)" stroke-width="4" stroke-linecap="round"/>
            <circle cx="200" cy="200" r="60" fill="var(--color-primary-light)"/>
            <text x="200" y="210" text-anchor="middle" font-size="40" fill="var(--color-primary)" font-weight="bold">✨</text>
          </svg>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-6);
      background: linear-gradient(135deg, var(--color-bg-secondary) 0%, var(--color-bg-primary) 100%);
    }

    .auth-container {
      display: grid;
      grid-template-columns: 1fr;
      max-width: 900px;
      width: 100%;
      gap: var(--space-8);
    }

    @media (min-width: 768px) {
      .auth-container {
        grid-template-columns: 1fr 1fr;
      }
    }

    .auth-card {
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-2xl);
      padding: var(--space-8);
      box-shadow: var(--shadow-xl);
    }

    .auth-header {
      text-align: center;
      margin-bottom: var(--space-8);
    }

    .logo {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-4);
      color: var(--color-text-primary);
      text-decoration: none;
    }

    .logo:hover {
      color: var(--color-primary);
    }

    .auth-header h1 {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
    }

    .auth-header p {
      margin: 0;
      color: var(--color-text-secondary);
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .form-field label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .form-input {
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-base);
      color: var(--color-text-primary);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .form-input:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-primary-light);
    }

    .form-input.error {
      border-color: var(--color-border-error);
    }

    .field-error {
      font-size: var(--font-size-xs);
      color: var(--color-error-600);
    }

    .password-input {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-input .form-input {
      padding-right: 48px;
    }

    .password-toggle {
      position: absolute;
      right: var(--space-3);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      color: var(--color-text-tertiary);
      background: none;
      border: none;
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .password-toggle:hover {
      color: var(--color-text-primary);
    }

    .password-strength {
      margin-top: var(--space-2);
    }

    .strength-bar {
      height: 4px;
      background: var(--color-border-primary);
      border-radius: 2px;
      overflow: hidden;
    }

    .strength-fill {
      height: 100%;
      transition: all var(--transition-normal);
    }

    .password-strength.weak .strength-fill { background: var(--color-error-500); }
    .password-strength.fair .strength-fill { background: var(--color-warning-500); }
    .password-strength.good .strength-fill { background: var(--color-primary); }
    .password-strength.strong .strength-fill { background: var(--color-success-500); }

    .strength-text {
      display: block;
      margin-top: var(--space-1);
      font-size: var(--font-size-xs);
      color: var(--color-text-tertiary);
    }

    .password-strength.weak .strength-text { color: var(--color-error-600); }
    .password-strength.fair .strength-text { color: var(--color-warning-600); }
    .password-strength.good .strength-text { color: var(--color-primary); }
    .password-strength.strong .strength-text { color: var(--color-success-600); }

    .form-options {
      margin-top: var(--space-2);
    }

    .checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      cursor: pointer;
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
      line-height: 1.5;
    }

    .checkbox {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }

    .checkbox-custom {
      flex-shrink: 0;
      width: 18px;
      height: 18px;
      margin-top: 2px;
      border: 2px solid var(--color-border-primary);
      border-radius: var(--radius-sm);
      transition: all var(--transition-fast);
    }

    .checkbox:checked + .checkbox-custom {
      background: var(--color-primary);
      border-color: var(--color-primary);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3'%3E%3Cpolyline points='20 6 9 17 4 12'%3E%3C/polyline%3E%3C/svg%3E");
      background-size: 14px;
      background-position: center;
      background-repeat: no-repeat;
    }

    .checkbox:focus-visible + .checkbox-custom {
      outline: 2px solid var(--color-border-focus);
      outline-offset: 2px;
    }

    .checkbox-label a {
      color: var(--color-primary);
    }

    .checkbox-label a:hover {
      text-decoration: underline;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      border-radius: var(--radius-md);
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
    }

    .btn-block {
      width: 100%;
    }

    .btn-primary {
      background-color: var(--color-primary);
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background-color: var(--color-primary-hover);
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .auth-footer {
      margin-top: var(--space-6);
      padding-top: var(--space-6);
      border-top: 1px solid var(--color-border-primary);
      text-align: center;
    }

    .auth-footer p {
      margin: 0;
      color: var(--color-text-secondary);
    }

    .auth-footer a {
      font-weight: var(--font-weight-medium);
    }

    .auth-illustration {
      display: none;
    }

    @media (min-width: 768px) {
      .auth-illustration {
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  showPassword = signal(false);

  registerForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
    terms: [false, Validators.requiredTrue]
  }, { validators: this.passwordMatchValidator });

  get nameField() { return this.registerForm.get('name')!; }
  get emailField() { return this.registerForm.get('email')!; }
  get passwordField() { return this.registerForm.get('password')!; }
  get confirmPasswordField() { return this.registerForm.get('confirmPassword')!; }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  clearError(): void {
    this.error.set(null);
  }

  passwordStrength = computed(() => {
    const password = this.passwordField.value || '';
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  });

  passwordStrengthClass = computed(() => {
    const strength = this.passwordStrength();
    if (strength <= 1) return 'weak';
    if (strength === 2) return 'fair';
    if (strength === 3) return 'good';
    return 'strong';
  });

  passwordStrengthLabel = computed(() => {
    const strength = this.passwordStrength();
    if (strength <= 1) return 'Weak password';
    if (strength === 2) return 'Fair password';
    if (strength === 3) return 'Good password';
    return 'Strong password';
  });

  async onSubmit(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const { confirmPassword, terms, ...registerData } = this.registerForm.value;
      await this.authService.register(registerData).toPromise();
      this.router.navigate(['/auctions']);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }
}