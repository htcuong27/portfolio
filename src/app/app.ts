import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CommandPaletteComponent } from './shared/components/command-palette/command-palette.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { DataService } from './shared/services/data.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, SidebarComponent, NavbarComponent, CommandPaletteComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly dataService = inject(DataService);

  protected readonly personalInfo = computed(() => this.dataService.getPersonalInfo());
  protected readonly shippedSystemsCount = computed(() =>
    this.dataService
      .getExperience()
      .reduce((total, experience) => total + experience.projects.length, 0),
  );
}
