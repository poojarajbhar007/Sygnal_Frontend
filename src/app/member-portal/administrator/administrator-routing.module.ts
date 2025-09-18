import { Routes, RouterModule } from "@angular/router";
import { NgModule } from "@angular/core";
import { SubsidiaryManageComponent } from "./subsidiary/subsidiary-manage.component";
import { CalendarEventComponent } from "./calendar-event/calendar-event.component";
import { CalendarLandingDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { DebtorLandingComponent } from "./debtor/debtor-landing.component";
import { EmployeeProfilePictureHistoryComponent } from "./employee-profile-picture/employee-profile-picture-history.component";
import { KendoModule } from '../../../shared/modules/kendo-module';
import { VendorLandingComponent } from "./vendor/vendor-landing.component";
import { SupplierListComponent } from "./supplier/supplier-list/supplier-list.component";
import { SupplierDataResolver } from "src/shared/services/global/reference-data/reference-data-resolver.service";
import { SubsidiaryTimeZoneDataResolver } from "src/shared/services/global/reference-data/reference-data-resolver.service";
import { DebtorDataResolver } from "src/shared/services/global/reference-data/reference-data-resolver.service";

const routes: Routes = [
  
    {
        path: 'profile-image-approvals',
        component: EmployeeProfilePictureHistoryComponent
    },
    {
        path: 'debtor',
        component: DebtorLandingComponent,
        resolve: {referenceData: DebtorDataResolver},
    },
    {
        path: 'calendar-events',
        component: CalendarEventComponent,
        resolve: { referenceData: CalendarLandingDataResolver }
    },
    {
        path: 'subsidiary',
        component: SubsidiaryManageComponent,
        resolve: { referenceData: SubsidiaryTimeZoneDataResolver },
    },
    {
        path: 'supplier',
        component: SupplierListComponent,
        resolve: { referenceData: SupplierDataResolver },
    },
    {
        path: 'vendor',
        component: VendorLandingComponent,
        resolve: { referenceData: SupplierDataResolver },
    },  
]

@NgModule({
  imports: [RouterModule.forChild(routes), KendoModule],
  exports: [RouterModule],
})

export class AdministratorRoutingModule {}
