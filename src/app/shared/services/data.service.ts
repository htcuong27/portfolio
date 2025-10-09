import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { PersonalInfo, Portfolio, Service, Testimonial } from '../models/portfolio.model';

@Injectable({
  providedIn: 'root',
})
export class DataService {
  private http = inject(HttpClient);

  data = signal<Portfolio>({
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
    skills: [],
    projects: [],
    blogPosts: [],
  });

  // load data once
  loadData() {
    return this.http.get<any[]>(`data.json?v=${new Date().getTime()}`).pipe(
      tap({
        next: (data: any) => {
          this.data.set(data);
        },
      }),
    );
  }


  // getSummary(): Observable<string> {
  //   return of(this.summary);
  // }

  getPersonalInfo(): PersonalInfo | null {
    return this.data().personalInfo;
  }

  getServices(): Service[] {
    return this.data().services;
  }

  getTestimonials(): Testimonial[] {
    return this.data().testimonials;
  }

  getSummary(): string {
    return this.data().summary;
  }

  getEducation(): any[] {
    return this.data().educations;
  }

  getExperience(): any[] {
    return this.data().experiences;
  }

  getSkills(): any[] {
    return this.data().skills;
  }

  // getTestimonials(): Observable<Testimonial[]> {
  //   return of(this.testimonials);
  // }

  // getEducation(): Observable<EducationItem[]> {
  //   return of(this.education);
  // }

  // getExperience(): Observable<ExperienceItem[]> {
  //   return of(this.experience);
  // }

  // getSkills(): Observable<Skill[]> {
  //   return of(this.skills);
  // }

  // getProjects(): Observable<Project[]> {
  //   return of(this.projects);
  // }

  // getBlogPosts(): Observable<BlogPost[]> {
  //   return of(this.blogPosts);
  // }
}
