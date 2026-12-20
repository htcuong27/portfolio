import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { DataService } from '../../../../shared/services/data.service';
import { DispatchPreviewComponent } from '../dispatch-preview/dispatch-preview.component';

type ValidatedField = 'fullName' | 'email' | 'message';

export interface DispatchedPayload {
  readonly subject: string;
  readonly formattedBrief: string;
  readonly mailtoUrl: string;
}

const FIELD_DOM_IDS: Record<ValidatedField, string> = {
  fullName: 'contact-full-name',
  email: 'contact-email',
  message: 'contact-message',
};

const FIELD_LABELS: Record<ValidatedField, string> = {
  fullName: 'Full Name',
  email: 'Email Address',
  message: 'Project / Role Brief',
};

@Component({
  selector: 'app-contact-form',
  standalone: true,
  imports: [ReactiveFormsModule, DispatchPreviewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact-form.component.html',
  styleUrl: './contact-form.component.scss',
})
export class ContactFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dataService = inject(DataService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  private announceTimer: ReturnType<typeof setTimeout> | null = null;

  readonly scopes = [
    'Full-Time Engineering Role',
    'Frontend / Angular Architecture',
    'Full-Stack Product Build',
    'General Inquiry',
  ] as const;

  readonly contactForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    topic: ['Full-Time Engineering Role'],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  readonly formValues = toSignal(this.contactForm.valueChanges, {
    initialValue: this.contactForm.getRawValue(),
  });

  readonly formStatus = toSignal(this.contactForm.statusChanges, {
    initialValue: this.contactForm.status,
  });

  readonly personalInfo = computed(() => this.dataService.getPersonalInfo());
  readonly recipientName = computed(
    () => this.personalInfo().name || 'Huynh Tan Cuong',
  );
  readonly recipientEmail = computed(
    () => this.personalInfo().email || 'ht.cuong2501@gmail.com',
  );

  readonly messageLength = computed(
    () => (this.formValues().message ?? '').length,
  );
  readonly isFormValid = computed(() => this.formStatus() === 'VALID');

  readonly submitAttempted = signal(false);
  readonly dispatchedPayload = signal<DispatchedPayload | null>(null);
  readonly briefCopied = signal(false);
  readonly liveAnnouncement = signal('');

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copyTimer !== null) {
        clearTimeout(this.copyTimer);
      }
      if (this.announceTimer !== null) {
        clearTimeout(this.announceTimer);
      }
    });
  }

  isFieldInvalid(fieldName: ValidatedField): boolean {
    const control = this.contactForm.controls[fieldName];
    return (
      control.invalid &&
      (this.submitAttempted() || (control.touched && control.dirty))
    );
  }

  onFieldBlur(fieldName: ValidatedField): void {
    const control = this.contactForm.controls[fieldName];
    if (control.invalid && control.dirty) {
      const msg = this.getErrorMessage(fieldName);
      if (msg) {
        this.scheduleAnnouncement(`${FIELD_LABELS[fieldName]}: ${msg}`);
      }
    }
  }

  getErrorMessage(fieldName: ValidatedField): string {
    const control = this.contactForm.controls[fieldName];
    if (control.hasError('required')) {
      if (fieldName === 'fullName') {
        return 'Enter your full name so I know who is reaching out.';
      }
      if (fieldName === 'email') {
        return 'Enter an email address in the format you@organization.com.';
      }
      return 'Provide a brief overview of the role, project, or inquiry.';
    }
    if (control.hasError('email')) {
      return 'Enter a valid email address in the format you@organization.com.';
    }
    if (control.hasError('minlength')) {
      const min = control.errors?.['minlength']?.requiredLength ?? 2;
      return `${FIELD_LABELS[fieldName]} must be at least ${min} characters.`;
    }
    return '';
  }

  messageAriaDescribedBy(): string {
    return this.isFieldInvalid('message')
      ? 'contact-message-counter contact-message-error'
      : 'contact-message-counter';
  }

  onSubmit(): void {
    this.submitAttempted.set(true);
    this.contactForm.markAllAsTouched();

    if (this.contactForm.invalid) {
      this.focusFirstInvalidField();
      return;
    }

    const raw = this.contactForm.getRawValue();
    const cleanName = raw.fullName.trim();
    const cleanEmail = raw.email.trim();
    const cleanTopic = raw.topic.trim() || 'General Inquiry';
    const cleanMessage = raw.message.trim();

    const subject = `[${cleanTopic}] — Inquiry from ${cleanName}`;
    const bodyLines = [
      `Hello ${this.recipientName()},`,
      '',
      cleanMessage,
      '',
      '---',
      `Sender: ${cleanName}`,
      `Reply Email: ${cleanEmail}`,
      `Collaboration Scope: ${cleanTopic}`,
    ];
    const mailBody = bodyLines.join('\n');
    const formattedBrief = [
      `TO: ${this.recipientName()} <${this.recipientEmail()}>`,
      `FROM: ${cleanName} <${cleanEmail}>`,
      `SCOPE: ${cleanTopic}`,
      `SUBJECT: ${subject}`,
      '',
      cleanMessage,
    ].join('\n');

    const mailtoUrl = `mailto:${this.recipientEmail()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody)}`;

    this.dispatchedPayload.set({
      subject,
      formattedBrief,
      mailtoUrl,
    });
    this.briefCopied.set(false);
  }

  async copyFormattedBrief(): Promise<void> {
    const payload = this.dispatchedPayload();
    if (!payload) {
      return;
    }
    try {
      await this.doc.defaultView?.navigator.clipboard.writeText(
        payload.formattedBrief,
      );
      this.briefCopied.set(true);
      if (this.copyTimer !== null) {
        clearTimeout(this.copyTimer);
      }
      this.copyTimer = setTimeout(() => {
        this.briefCopied.set(false);
        this.copyTimer = null;
      }, 2600);
    } catch {
      this.briefCopied.set(false);
    }
  }

  resetComposer(): void {
    this.contactForm.reset({
      fullName: '',
      email: '',
      topic: 'Full-Time Engineering Role',
      message: '',
    });
    this.submitAttempted.set(false);
    this.dispatchedPayload.set(null);
    this.briefCopied.set(false);
    this.liveAnnouncement.set('');
  }

  private focusFirstInvalidField(): void {
    const order: ValidatedField[] = ['fullName', 'email', 'message'];
    for (const field of order) {
      if (this.contactForm.controls[field].invalid) {
        const el = this.doc.getElementById(FIELD_DOM_IDS[field]);
        el?.focus();
        return;
      }
    }
  }

  private scheduleAnnouncement(text: string): void {
    if (this.announceTimer !== null) {
      clearTimeout(this.announceTimer);
    }
    this.liveAnnouncement.set('');
    this.announceTimer = setTimeout(() => {
      this.liveAnnouncement.set(text);
      this.announceTimer = null;
    }, 350);
  }
}
