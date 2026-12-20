import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import {
  EducationItem,
  ExperienceItem,
  Language,
  PersonalInfo,
  Portfolio,
  Service,
  Skill,
  Testimonial,
} from '../models/portfolio.model';

const EMPTY_PORTFOLIO: Portfolio = {
  personalInfo: {
    name: '',
    title: '',
    avatar: '',
    phone: '',
    email: '',
    birthday: '',
    location: '',
    socialLinks: [],
  },
  summary: '',
  services: [],
  testimonials: [],
  educations: [],
  experiences: [],
  skills: {
    core: [],
    soft: [],
  },
  languages: [],
  blogPosts: [],
};

@Injectable({
  providedIn: 'root',
})
export class DataService {
  private readonly http = inject(HttpClient);
  private readonly _data = signal<Portfolio>(EMPTY_PORTFOLIO);
  private dataRequest$: Observable<Portfolio> | null = null;

  readonly data = this._data.asReadonly();

  loadData(): Observable<Portfolio> {
    if (!this.dataRequest$) {
      this.dataRequest$ = this.http.get<Portfolio>('data.json').pipe(
        tap((portfolio) => this._data.set(portfolio)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.dataRequest$;
  }

  getPersonalInfo(): PersonalInfo {
    return this._data().personalInfo;
  }

  getServices(): Service[] {
    return this._data().services;
  }

  getTestimonials(): Testimonial[] {
    return this._data().testimonials;
  }

  getSummary(): string {
    return this._data().summary;
  }

  getEducation(): EducationItem[] {
    return this._data().educations;
  }

  getExperience(): ExperienceItem[] {
    return this._data().experiences;
  }

  getSkills(): Skill {
    return this._data().skills;
  }

  getLanguages(): Language[] {
    return this._data().languages;
  }
}
