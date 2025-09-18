import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-company-configuration-header',
    templateUrl: './company-configuration-header.component.html',
    styleUrls: ['./company-configuration-header.component.scss']
})

export class CompanyConfigurationHeaderComponent {

    @Input() logoUrl : string;
    @Input() companyDetails : any;
}
