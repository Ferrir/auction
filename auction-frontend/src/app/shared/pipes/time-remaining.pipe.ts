import { Pipe, PipeTransform, inject, Signal } from '@angular/core';
import { signal, computed, effect, OnDestroy, DestroyRef } from '@angular/core';

@Pipe({
  name: 'timeRemaining',
  standalone: true,
  pure: false // Impure because it updates every second
})
export class TimeRemainingPipe implements PipeTransform, OnDestroy {
  private destroyRef = inject(DestroyRef);
  private tickSignal = signal(0);
  private intervalId: any;

  transform(endTime: string | Date | number | null | undefined): string {
    if (!endTime) return '';

    const end = new Date(endTime).getTime();
    const now = Date.now();
    const diff = end - now;

    if (diff <= 0) {
      return 'Ended';
    }

    // Subscribe to tick signal to update every second
    this.tickSignal();

    return this.formatDuration(diff);
  }

  private formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      const remainingHours = hours % 24;
      return `${days}d ${remainingHours}h`;
    }

    if (hours > 0) {
      const remainingMinutes = minutes % 60;
      return `${hours}h ${remainingMinutes}m`;
    }

    if (minutes > 0) {
      const remainingSeconds = seconds % 60;
      return `${minutes}m ${remainingSeconds}s`;
    }

    return `${seconds}s`;
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}

// Alternative: Pure pipe with external signal for better performance
export function createTimeRemainingSignal(endTime: string | Date | number): Signal<string> {
  const end = new Date(endTime).getTime();
  const tick = signal(0);

  // Update every second
  const interval = setInterval(() => tick.update(v => v + 1), 1000);

  return computed(() => {
    tick(); // Subscribe to tick
    const diff = end - Date.now();
    if (diff <= 0) return 'Ended';
    return formatDuration(diff);
  });
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  }

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  }

  if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  }

  return `${seconds}s`;
}