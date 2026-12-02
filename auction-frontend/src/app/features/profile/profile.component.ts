import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { User, UpdateProfileRequest } from '../../core/models';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../shared/components/error-display/error-display.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, LoadingSpinnerComponent, ErrorDisplayComponent],
  template: `
    <div class="profile-page">
      <div class="profile-container">
        <header class="profile-header">
          <h1>Profile Settings</h1>
          <p>Manage your account information and preferences</p>
        </header>

        @if (loading()) {
          <app-loading-spinner [show]="true" message="Loading profile..." />
        } @else {
          <div class="profile-grid">
            <section class="profile-section">
              <div class="section-header">
                <h2>Account Information</h2>
              </div>

              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="profile-form">
                <div class="form-field">
                  <label for="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    formControlName="name"
                    class="form-input"
                    [class.error]="nameField.invalid && nameField.touched"
                  >
                  @if (nameField.invalid && nameField.touched) {
                    <span class="field-error">Name is required (2-100 characters)</span>
                  }
                </div>

                <div class="form-field">
                  <label for="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    [value]="user()?.email"
                    class="form-input"
                    disabled
                  >
                  <span class="field-hint">Email cannot be changed. Contact support if needed.</span>
                </div>

                <div class="form-field">
                  <label for="phoneNumber">Phone Number</label>
                  <input
                    type="tel"
                    id="phoneNumber"
                    formControlName="phoneNumber"
                    class="form-input"
                    placeholder="+55 11 99999-9999"
                  >
                </div>

                <div class="form-field">
                  <label for="address">Address</label>
                  <textarea
                    id="address"
                    formControlName="address"
                    class="form-textarea"
                    rows="3"
                    placeholder="Your address for shipping"
                  ></textarea>
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn-primary" [disabled]="profileForm.invalid || saving()">
                    @if (saving()) {
                      <app-loading-spinner [inline]="true" [size]="20" />
                    } @else {
                      Save Changes
                    }
                  </button>
                </div>
              </form>

              @if (profileError()) {
                <app-error-display
                  [error]="profileError()"
                  [inline]="true"
                  [dismissible]="true"
                  (dismiss)="clearProfileError()"
                />
              }

              @if (profileSuccess()) {
                <div class="success-message">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  Profile updated successfully!
                </div>
              }
            </section>

            <section class="profile-section">
              <div class="section-header">
                <h2>Change Password</h2>
              </div>

              <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="profile-form">
                <div class="form-field">
                  <label for="currentPassword">Current Password</label>
                  <input
                    type="password"
                    id="currentPassword"
                    formControlName="currentPassword"
                    class="form-input"
                    [class.error]="currentPasswordField.invalid && currentPasswordField.touched"
                  >
                </div>

                <div class="form-field">
                  <label for="newPassword">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    formControlName="newPassword"
                    class="form-input"
                    [class.error]="newPasswordField.invalid && newPasswordField.touched"
                  >
                  @if (newPasswordField.invalid && newPasswordField.touched) {
                    <span class="field-error">Password must be at least 8 characters</span>
                  }
                </div>

                <div class="form-field">
                  <label for="confirmNewPassword">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmNewPassword"
                    formControlName="confirmNewPassword"
                    class="form-input"
                    [class.error]="confirmNewPasswordField.invalid && confirmNewPasswordField.touched"
                  >
                  @if (confirmNewPasswordField.invalid && confirmNewPasswordField.touched) {
                    <span class="field-error">Passwords do not match</span>
                  }
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn-secondary" [disabled]="passwordForm.invalid || changingPassword()">
                    @if (changingPassword()) {
                      <app-loading-spinner [inline]="true" [size]="20" />
                    } @else {
                      Update Password
                    }
                  </button>
                </div>
              </form>

              @if (passwordError()) {
                <app-error-display
                  [error]="passwordError()"
                  [inline]="true"
                  [dismissible]="true"
                  (dismiss)="clearPasswordError()"
                />
              }

              @if (passwordSuccess()) {
                <div class="success-message">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  Password changed successfully!
                </div>
              }
            </section>

            <section class="profile-section danger-zone">
              <div class="section-header">
                <h2>Danger Zone</h2>
              </div>
              <div class="danger-card">
                <div class="danger-info">
                  <h3>Delete Account</h3>
                  <p>Once you delete your account, there is no going back. Please be certain.</p>
                </div>
                <button class="btn btn-danger" (click)="confirmDeleteAccount()">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                  Delete Account
                </button>
              </div>
            </section>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .profile-page {
      padding: var(--space-6);
      max-width: 1000px;
      margin: 0 auto;
    }

    .profile-header {
      margin-bottom: var(--space-8);
    }

    .profile-header h1 {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
    }

    .profile-header p {
      margin: 0;
      color: var(--color-text-secondary);
    }

    .profile-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-6);
    }

    @media (min-width: 768px) {
      .profile-grid {
        grid-template-columns: 1fr 1fr;
      }

      .danger-zone {
        grid-column: span 2;
      }
    }

    .profile-section {
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      padding: var(--space-6);
    }

    .section-header {
      margin-bottom: var(--space-6);
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--color-border-primary);
    }

    .section-header h2 {
      margin: 0;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
    }

    .profile-form {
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

    .form-input,
    .form-textarea {
      padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-base);
      color: var(--color-text-primary);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .form-input:focus,
    .form-textarea:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-primary-light);
    }

    .form-input.error {
      border-color: var(--color-border-error);
    }

    .form-input:disabled {
      background: var(--color-bg-tertiary);
      color: var(--color-text-tertiary);
    }

    .form-textarea {
      resize: vertical;
      min-height: 80px;
      font-family: inherit;
    }

    .field-error {
      font-size: var(--font-size-xs);
      color: var(--color-error-600);
    }

    .field-hint {
      font-size: var(--font-size-xs);
      color: var(--color-text-tertiary);
    }

    .form-actions {
      margin-top: var(--space-2);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius-md);
      border: none;
      cursor: pointer;
      transition: all var(--transition-fast);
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

    .btn-secondary {
      background-color: var(--color-bg-secondary);
      color: var(--color-text-primary);
      border: 1px solid var(--color-border-primary);
    }

    .btn-secondary:hover:not(:disabled) {
      background-color: var(--color-bg-tertiary);
      border-color: var(--color-border-secondary);
    }

    .btn-danger {
      background-color: var(--color-error-600);
      color: white;
    }

    .btn-danger:hover {
      background-color: var(--color-error-700);
    }

    .success-message {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-4);
      padding: var(--space-3) var(--space-4);
      background: var(--color-success-50);
      border: 1px solid var(--color-success-200);
      border-radius: var(--radius-md);
      color: var(--color-success-700);
      font-weight: var(--font-weight-medium);
      animation: slideIn 0.3s ease;
    }

    @keyframes slideIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .danger-zone {
      border-color: var(--color-error-200);
    }

    .danger-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-4);
      background: var(--color-error-50);
      border: 1px solid var(--color-error-200);
      border-radius: var(--radius-lg);
    }

    .danger-info h3 {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--color-error-800);
    }

    .danger-info p {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--color-error-600);
    }
  `]
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  user = this.authService.user;

  loading = signal(true);
  saving = signal(false);
  changingPassword = signal(false);

  profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phoneNumber: [''],
    address: ['']
  });

  passwordForm: FormGroup = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmNewPassword: ['', Validators.required]
  }, { validators: this.passwordMatchValidator });

  profileError = signal<string | null>(null);
  profileSuccess = signal(false);
  passwordError = signal<string | null>(null);
  passwordSuccess = signal(false);

  get nameField() { return this.profileForm.get('name')!; }
  get currentPasswordField() { return this.passwordForm.get('currentPassword')!; }
  get newPasswordField() { return this.passwordForm.get('newPassword')!; }
  get confirmNewPasswordField() { return this.passwordForm.get('confirmNewPassword')!; }

  ngOnInit(): void {
    this.loadProfile();
  }

  private loadProfile(): void {
    this.loading.set(true);
    this.authService.getProfile().subscribe({
      next: (user) => {
        this.profileForm.patchValue({
          name: user.name,
          phoneNumber: (user as any).phoneNumber || '',
          address: (user as any).address || ''
        });
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const newPass = form.get('newPassword')?.value;
    const confirmPass = form.get('confirmNewPassword')?.value;
    return newPass === confirmPass ? null : { mismatch: true };
  }

  clearProfileError(): void { this.profileError.set(null); this.profileSuccess.set(false); }
  clearPasswordError(): void { this.passwordError.set(null); this.passwordSuccess.set(false); }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.clearProfileError();

    const data: UpdateProfileRequest = this.profileForm.value;

    this.authService.updateProfile(data).subscribe({
      next: () => {
        this.profileSuccess.set(true);
        this.saving.set(false);
        setTimeout(() => this.profileSuccess.set(false), 3000);
      },
      error: (err) => {
        this.profileError.set(err.error?.message || 'Failed to update profile');
        this.saving.set(false);
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.changingPassword.set(true);
    this.clearPasswordError();

    const { confirmNewPassword, ...data } = this.passwordForm.value;

    this.authService.changePassword(data).subscribe({
      next: () => {
        this.passwordSuccess.set(true);
        this.passwordForm.reset();
        this.changingPassword.set(false);
        setTimeout(() => this.passwordSuccess.set(false), 3000);
      },
      error: (err) => {
        this.passwordError.set(err.error?.message || 'Failed to change password');
        this.changingPassword.set(false);
      }
    });
  }

  confirmDeleteAccount(): void {
    if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      // In real app, call delete account API
      console.log('Delete account requested');
    }
  }
}