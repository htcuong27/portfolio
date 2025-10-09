import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, signal } from '@angular/core';
import { Service, Testimonial } from '../../shared/models/portfolio.model';
import { DataService } from '../../shared/services/data.service';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss'],
  imports: [CommonModule],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AboutComponent {
  services = signal<Service[]>([]);
  testimonials =  signal<Testimonial[]>([]);
  currentTestimonial = signal(0);
  summary = signal('');

  private dataService = inject(DataService);

  constructor() {
    effect(() => {
      const services = this.dataService.getServices();
      const testimonials = this.dataService.getTestimonials();
      const summary = this.dataService.getSummary();

      this.services.set(services);
      this.testimonials.set(testimonials);
      this.summary.set(summary);
    });
  }

  nextTestimonial(): void {
    this.currentTestimonial.update((cur) => cur + 1 % this.testimonials().length);
  }

  prevTestimonial(): void {
    this.currentTestimonial.update((cur) => cur === 0 ? this.testimonials().length - 1 : cur - 1)
  }
}
