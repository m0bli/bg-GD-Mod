import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { JezykService } from '../../uslugi/jezyk.service';

@Component({
  selector: 'app-nawigacja',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './nawigacja.html',
  styleUrl: './nawigacja.css'
})
export class Nawigacja { readonly tl = inject(JezykService); }
