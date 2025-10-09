import { BreakpointObserver } from '@angular/cdk/layout';
import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, OnInit, signal } from '@angular/core';
import { PersonalInfo } from '../../models/portfolio.model';
import { DataService } from '../../services/data.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  imports: [CommonModule],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]

})
export class SidebarComponent implements OnInit {
  private dataService = inject(DataService);
  private breakpointObserver = inject(BreakpointObserver);

  protected personalInfo = signal<PersonalInfo | null>(null);
  protected isOpen = signal(false);

  constructor() {
    effect(() => {
      const personalInfo = this.dataService.getPersonalInfo();
      this.personalInfo.set(personalInfo);
    });
  }

  ngOnInit(): void {
    this.breakpointObserver.observe(['']);
  }

  toggleSidebar(): void {
    this.isOpen.update((prev) => !prev);
  }
}
