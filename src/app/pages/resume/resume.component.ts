import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, signal } from '@angular/core';
import { EducationItem, ExperienceItem, Skill } from '../../shared/models/portfolio.model';
import { DataService } from '../../shared/services/data.service';

@Component({
  selector: 'app-resume',
  templateUrl: './resume.component.html',
  styleUrls: ['./resume.component.scss'],
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class ResumeComponent {
  private dataService = inject(DataService);
  education = signal<EducationItem[]>([]);
  experience = signal<ExperienceItem[]>([]);
  skills = signal<Skill[]>([]);

  constructor() {
    effect(() => {
      const education = this.dataService.getEducation();
      const experience = this.dataService.getExperience();
      const skills = this.dataService.getSkills();

      this.education.set(education);
      this.experience.set(experience);
      this.skills.set(skills);
    })
  }
}
