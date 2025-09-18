import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { Configuration } from '../../../../shared/utilities/configuration';
import { ComponentBase } from '../common/component-base.component';
import { MatDialog } from '@angular/material/dialog';
import { AddressSearchDialogComponent } from './address-search-dialog/address-search-dialog.component';
import { AddressDetails } from './address-details';
import { StorageHandlerService } from '../../../../shared/services/global/storagehandler.service';

@Component({
  selector: 'address-directive',
  templateUrl: './address.component.html',
    styleUrls: ['./address.component.scss']
})
export class AddressComponent extends ComponentBase implements OnInit {

    @Input() component: UntypedFormGroup; // address component
    @Input() inputParams: Array<any>;
    public isViewMode: boolean = true;
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    constructor(private configs: Configuration
        , public fb: UntypedFormBuilder, private addressSearchDialog: MatDialog,
        private storageService: StorageHandlerService
    ) {
        super(fb);
    }

    ngOnInit(): void {

        //loads Google Address JS API
        this.loadGoogleAPIScript();
    }

    loadGoogleAPIScript() {
        const script = document.createElement('script')
        script.src = this.configs.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
        document.head.append(script);
        this.addBranchingControllers(this.component);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['inputParams']) {
            if (changes['inputParams'] && changes['inputParams']['currentValue']['isViewMode'])
                this.isViewMode = true;
            else if (changes['inputParams'] && !changes['inputParams']['currentValue']['isViewMode'])
                this.isViewMode = false;

            var addressHeaderControl = this.component.get('formHeaderAnswerAddress');
            if (addressHeaderControl) {
                const addressControls = addressHeaderControl['controls'][0];
                addressControls.get('address').disable();
                addressControls.get('postalCode').disable();
                addressControls.get('state').disable();
                addressControls.get('vicinity').disable();
            }
        }

        if (changes['isFormSubmitted']['currentValue']) {
            this.component['controls'].formHeaderAnswerAddress['controls'][0].markAsTouched();
        }
        
    }

    public searchAddress() {

        const dialogRef = this.addressSearchDialog.open(AddressSearchDialogComponent, { maxWidth: "800px", panelClass: "hcc-cd" });
        
        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {
                this.bindControlValues(result.data?.data);
            }
        })
    }

    private bindControlValues(addressDetails: AddressDetails) {
        const addressFormArray = this.component.get('formHeaderAnswerAddress');
        if (addressFormArray) {
            const addressFormControls = addressFormArray['controls'][0];
            if (addressFormControls) {
                addressFormControls.patchValue(addressDetails);
                //addressFormControls.get('id').patchValue(0);
            }
        }
    }
}
