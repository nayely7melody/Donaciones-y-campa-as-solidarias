import { Routes } from '@angular/router';
import { CatalogoCampanias } from './components/catalogo-campanias/catalogo-campanias';
import { DetalleCampania } from './components/detalle-campania/detalle-campania';
import { CrudCampanias } from './components/crud-campanias/crud-campanias';
import { CrudDonaciones } from './components/crud-donaciones/crud-donaciones';
import { CrudDonantes } from './components/crud-donantes/crud-donantes';
import { CrudBeneficiarios } from './components/crud-beneficiarios/crud-beneficiarios';
import { CrudParticipaciones } from './components/crud-participaciones/crud-participaciones';

export const routes: Routes = [
  { path: 'catalogo', component: CatalogoCampanias },
  { path: 'campania-detalle/:id', component: DetalleCampania },
  { path: 'campanias', component: CrudCampanias },
  { path: 'donaciones', component: CrudDonaciones },
  { path: 'donaciones/:campaniaId', component: CrudDonaciones },
  { path: 'donantes', component: CrudDonantes },
  { path: 'beneficiarios', component: CrudBeneficiarios },
  { path: 'voluntarios', component: CrudParticipaciones },
  { path: '', redirectTo: 'catalogo', pathMatch: 'full' },
  { path: '**', redirectTo: 'catalogo' },
];
