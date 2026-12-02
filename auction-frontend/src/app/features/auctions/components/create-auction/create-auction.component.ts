import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CreateAuctionRequest, MoneyInput, AuctionStatus } from '../../../../core/models';
import { AuctionService } from '../../../../core/services/auction.service';
import { CurrencyPipe } from '../../../../shared/pipes/currency.pipe';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ErrorDisplayComponent } from '../../../../shared/components/error-display/error-display.component';
import { MoneyUtils } from '../../../../core/models/money.model';

@Component({
  selector: 'app-create-auction',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CurrencyPipe,
    LoadingSpinnerComponent,
    ErrorDisplayComponent
  ],
  template: `
    <div class="create-auction-page">
      <header class="page-header">
        <div>
          <h1>Create New Auction</h1>
          <p class="page-description">Fill in the details below to list your item for auction</p>
        </div>
        <a routerLink="/auctions" class="btn btn-secondary">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Auctions
        </a>
      </header>

      @if (loading()) {
        <app-loading-spinner [show]="true" message="Creating auction..." />
      } @else {
        <form [formGroup]="auctionForm" (ngSubmit)="onSubmit()" class="auction-form">
          <div class="form-section">
            <h2>Basic Information</h2>

            <div class="form-row">
              <div class="form-field">
                <label for="title">Title *</label>
                <input
                  type="text"
                  id="title"
                  formControlName="title"
                  class="form-input"
                  placeholder="e.g., Vintage Rolex Submariner 1985"
                  [class.error]="titleField.invalid && titleField.touched"
                >
                @if (titleField.invalid && titleField.touched) {
                  <span class="field-error">Title is required (max 200 characters)</span>
                }
              </div>
            </div>

            <div class="form-row">
              <div class="form-field">
                <label for="description">Description</label>
                <textarea
                  id="description"
                  formControlName="description"
                  class="form-textarea"
                  rows="4"
                  placeholder="Describe your item in detail..."
                ></textarea>
              </div>
            </div>

            <div class="form-row two-cols">
              <div class="form-field">
                <label for="category">Category</label>
                <select id="category" formControlName="category" class="form-select">
                  <option value="">Select category</option>
                  <option value="collectibles">Collectibles</option>
                  <option value="art">Art</option>
                  <option value="jewelry">Jewelry & Watches</option>
                  <option value="electronics">Electronics</option>
                  <option value="vehicles">Vehicles</option>
                  <option value="real-estate">Real Estate</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div class="form-field">
                <label for="condition">Condition</label>
                <select id="condition" formControlName="condition" class="form-select">
                  <option value="">Select condition</option>
                  <option value="new">New</option>
                  <option value="like-new">Like New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h2>Pricing</h2>

            <div class="form-row three-cols">
              <div class="form-field">
                <label for="startingPrice">Starting Price *</label>
                <div class="money-input">
                  <span class="currency-prefix">R$</span>
                  <input
                    type="number"
                    id="startingPrice"
                    formControlName="startingPrice"
                    class="form-input"
                    placeholder="0.00"
                    step="0.01"
                    min="0.01"
                    [class.error]="startingPriceField.invalid && startingPriceField.touched"
                  >
                </div>
                @if (startingPriceField.invalid && startingPriceField.touched) {
                  <span class="field-error">Starting price must be greater than 0</span>
                }
              </div>

              <div class="form-field">
                <label for="reservePrice">Reserve Price (Optional)</label>
                <div class="money-input">
                  <span class="currency-prefix">R$</span>
                  <input
                    type="number"
                    id="reservePrice"
                    formControlName="reservePrice"
                    class="form-input"
                    placeholder="0.00"
                    step="0.01"
                    min="0.01"
                  >
                </div>
                <span class="field-hint">Minimum price you're willing to accept</span>
              </div>

              <div class="form-field">
                <label for="minBidIncrement">Minimum Bid Increment *</label>
                <div class="money-input">
                  <span class="currency-prefix">R$</span>
                  <input
                    type="number"
                    id="minBidIncrement"
                    formControlName="minBidIncrement"
                    class="form-input"
                    placeholder="1.00"
                    step="0.01"
                    min="0.01"
                    [class.error]="minBidIncrementField.invalid && minBidIncrementField.touched"
                  >
                </div>
                @if (minBidIncrementField.invalid && minBidIncrementField.touched) {
                  <span class="field-error">Minimum increment must be greater than 0</span>
                }
              </div>
            </div>

            @if (reservePriceValue() && startingPriceValue()) {
              <div class="price-validation"
                [class.warning]="reservePriceValue() <= startingPriceValue()">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  @if (reservePriceValue() <= startingPriceValue()) {
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  } @else {
                    <polyline points="20 6 9 17 4 12"></polyline>
                  }
                </svg>
                <span>
                  @if (reservePriceValue() <= startingPriceValue()) {
                    Reserve price should be higher than starting price
                  } @else {
                    Reserve price is valid
                  }
                </span>
              </div>
            }
          </div>

          <div class="form-section">
            <h2>Schedule</h2>

            <div class="form-row two-cols">
              <div class="form-field">
                <label for="startTime">Start Date & Time *</label>
                <input
                  type="datetime-local"
                  id="startTime"
                  formControlName="startTime"
                  class="form-input"
                  [min]="minStartTime()"
                  [class.error]="startTimeField.invalid && startTimeField.touched"
                >
                @if (startTimeField.invalid && startTimeField.touched) {
                  <span class="field-error">Start time is required and must be in the future</span>
                }
              </div>

              <div class="form-field">
                <label for="endTime">End Date & Time *</label>
                <input
                  type="datetime-local"
                  id="endTime"
                  formControlName="endTime"
                  class="form-input"
                  [min]="minEndTime()"
                  [class.error]="endTimeField.invalid && endTimeField.touched"
                >
                @if (endTimeField.invalid && endTimeField.touched) {
                  <span class="field-error">End time must be after start time</span>
                }
              </div>
            </div>

            @if (startTimeValue() && endTimeValue()) {
              <div class="duration-info">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Auction duration: {{ calculateDuration() }}</span>
              </div>
            }
          </div>

          <div class="form-section">
            <h2>Images (Optional)</h2>
            <div class="image-upload">
              <div class="upload-area" (click)="fileInput.click()" (dragover)="onDragOver($event)" (drop)="onDrop($event)">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <p>Drag & drop images here, or click to browse</p>
                <span class="upload-hint">Supports JPG, PNG, WebP up to 10MB each</span>
              </div>
              <input #fileInput type="file" multiple accept="image/*" (change)="onFilesSelected($event)" hidden>
              @if (selectedImages().length > 0) {
                <div class="image-previews">
                  @for (img of selectedImages(); track img.id; let i = $index) {
                    <div class="image-preview">
                      <img [src]="img.url" [alt]="'Image ' + (i + 1)">
                      <button type="button" class="remove-btn" (click)="removeImage(i)" aria-label="Remove image">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          @if (error()) {
            <app-error-display
              [error]="error()"
              [inline]="true"
              [dismissible]="true"
              (dismiss)="clearError()"
            />
          }

          <div class="form-actions">
            <button type="button" class="btn btn-secondary" (click)="goBack()">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" [disabled]="auctionForm.invalid || submitting()">
              @if (submitting()) {
                <app-loading-spinner [inline]="true" [size]="20" />
              } @else {
                Create Auction
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [`
    .create-auction-page {
      padding: var(--space-6);
      max-width: 800px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
      margin-bottom: var(--space-8);
      flex-wrap: wrap;
    }

    .page-header h1 {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
    }

    .page-description {
      margin: 0;
      color: var(--color-text-secondary);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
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

    .btn-secondary:hover {
      background-color: var(--color-bg-tertiary);
      border-color: var(--color-border-secondary);
    }

    .auction-form {
      display: flex;
      flex-direction: column;
      gap: var(--space-8);
    }

    .form-section {
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-xl);
      padding: var(--space-6);
    }

    .form-section h2 {
      margin: 0 0 var(--space-6);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-primary);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--color-border-primary);
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-4);
    }

    .form-row.two-cols {
      grid-template-columns: repeat(2, 1fr);
    }

    .form-row.three-cols {
      grid-template-columns: repeat(3, 1fr);
    }

    @media (max-width: 768px) {
      .form-row.two-cols,
      .form-row.three-cols {
        grid-template-columns: 1fr;
      }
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
    .form-textarea,
    .form-select {
      padding: var(--space-3);
      font-size: var(--font-size-base);
      color: var(--color-text-primary);
      background: var(--color-bg-primary);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-md);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .form-input:focus,
    .form-textarea:focus,
    .form-select:focus {
      outline: none;
      border-color: var(--color-border-focus);
      box-shadow: 0 0 0 3px var(--color-primary-light);
    }

    .form-input.error,
    .form-textarea.error,
    .form-select.error {
      border-color: var(--color-border-error);
    }

    .form-textarea {
      resize: vertical;
      min-height: 100px;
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

    .money-input {
      position: relative;
      display: flex;
      align-items: center;
    }

    .currency-prefix {
      position: absolute;
      left: var(--space-3);
      color: var(--color-text-tertiary);
      font-weight: var(--font-weight-medium);
      pointer-events: none;
    }

    .money-input .form-input {
      padding-left: var(--space-8);
    }

    .price-validation {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-3);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
    }

    .price-validation.warning {
      background: var(--color-warning-50);
      color: var(--color-warning-700);
      border: 1px solid var(--color-warning-200);
    }

    .price-validation:not(.warning) {
      background: var(--color-success-50);
      color: var(--color-success-700);
      border: 1px solid var(--color-success-200);
    }

    .duration-info {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-3);
      padding: var(--space-3);
      background: var(--color-bg-secondary);
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }

    .image-upload .upload-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-8);
      border: 2px dashed var(--color-border-secondary);
      border-radius: var(--radius-lg);
      cursor: pointer;
      transition: all var(--transition-fast);
    }

    .image-upload .upload-area:hover,
    .image-upload .upload-area.drag-over {
      border-color: var(--color-primary);
      background: var(--color-primary-light);
    }

    .image-upload .upload-area svg {
      color: var(--color-text-tertiary);
    }

    .image-upload .upload-area p {
      margin: 0;
      font-weight: var(--font-weight-medium);
      color: var(--color-text-primary);
    }

    .upload-hint {
      font-size: var(--font-size-sm);
      color: var(--color-text-tertiary) !important;
    }

    .image-previews {
      display: flex;
      gap: var(--space-3);
      margin-top: var(--space-4);
      overflow-x: auto;
      padding-bottom: var(--space-2);
    }

    .image-preview {
      position: relative;
      flex-shrink: 0;
      width: 100px;
      height: 100px;
      border-radius: var(--radius-md);
      overflow: hidden;
    }

    .image-preview img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .remove-btn {
      position: absolute;
      top: var(--space-1);
      right: var(--space-1);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      background: rgba(0, 0, 0, 0.6);
      color: white;
      border-radius: var(--radius-full);
      transition: background var(--transition-fast);
    }

    .remove-btn:hover {
      background: var(--color-error-600);
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      padding-top: var(--space-4);
      border-top: 1px solid var(--color-border-primary);
    }
  `]
})
export class CreateAuctionComponent {
  private fb = inject(FormBuilder);
  private auctionService = inject(AuctionService);
  private router = inject(Router);

  submitting = signal(false);
  error = signal<string | null>(null);
  selectedImages = signal<Array<{ id: string; file: File; url: string }>>([]);

  auctionForm: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    category: [''],
    condition: [''],
    startingPrice: [0, [Validators.required, Validators.min(0.01)]],
    reservePrice: [0],
    minBidIncrement: [1, [Validators.required, Validators.min(0.01)]],
    startTime: ['', Validators.required],
    endTime: ['', Validators.required]
  });

  // Form field getters
  get titleField() { return this.auctionForm.get('title')!; }
  get startingPriceField() { return this.auctionForm.get('startingPrice')!; }
  get reservePriceField() { return this.auctionForm.get('reservePrice')!; }
  get minBidIncrementField() { return this.auctionForm.get('minBidIncrement')!; }
  get startTimeField() { return this.auctionForm.get('startTime')!; }
  get endTimeField() { return this.auctionForm.get('endTime')!; }

  // Computed values
  startingPriceValue = computed(() => this.auctionForm.get('startingPrice')?.value || 0);
  reservePriceValue = computed(() => this.auctionForm.get('reservePrice')?.value || 0);
  startTimeValue = computed(() => this.auctionForm.get('startTime')?.value);
  endTimeValue = computed(() => this.auctionForm.get('endTime')?.value);

  minStartTime = computed(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });

  minEndTime = computed(() => {
    const start = this.startTimeValue();
    if (!start) return this.minStartTime();
    const date = new Date(start);
    date.setHours(date.getHours() + 1);
    return date.toISOString().slice(0, 16);
  });

  calculateDuration = computed(() => {
    const start = this.startTimeValue();
    const end = this.endTimeValue();
    if (!start || !end) return '';

    const diff = new Date(end).getTime() - new Date(start).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    const parts = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
    if (minutes > 0) parts.push(`${minutes} minute${minutes > 1 ? 's' : ''}`);
    return parts.join(', ') || 'Less than a minute';
  });

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).classList.add('drag-over');
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).classList.remove('drag-over');
    const files = event.dataTransfer?.files;
    if (files) this.processFiles(files);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.processFiles(input.files);
  }

  private processFiles(files: FileList): void {
    const validFiles = Array.from(files).filter(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      return validTypes.includes(file.type) && file.size <= 10 * 1024 * 1024;
    });

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.selectedImages.update(images => [...images, {
          id: crypto.randomUUID(),
          file,
          url: e.target?.result as string
        }]);
      };
      reader.readAsDataURL(file);
    });
  }

  removeImage(index: number): void {
    this.selectedImages.update(images => images.filter((_, i) => i !== index));
  }

  async onSubmit(): Promise<void> {
    if (this.auctionForm.invalid) {
      this.auctionForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    const formValue = this.auctionForm.value;

    const request: CreateAuctionRequest = {
      title: formValue.title,
      description: formValue.description || null,
      startingPrice: MoneyUtils.toInput(MoneyUtils.create(formValue.startingPrice)),
      reservePrice: formValue.reservePrice > 0 ? MoneyUtils.toInput(MoneyUtils.create(formValue.reservePrice)) : null,
      minBidIncrement: MoneyUtils.toInput(MoneyUtils.create(formValue.minBidIncrement)),
      startTime: new Date(formValue.startTime).toISOString(),
      endTime: new Date(formValue.endTime).toISOString()
    };

    try {
      const auction = await this.auctionService.createAuction(request).toPromise();
      if (auction) {
        this.router.navigate(['/auctions', auction.id]);
      }
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Failed to create auction');
    } finally {
      this.submitting.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/auctions']);
  }

  clearError(): void {
    this.error.set(null);
  }
}