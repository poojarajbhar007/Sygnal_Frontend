import { Component, ElementRef, EventEmitter, Inject, Input, OnInit, Output, Renderer2, ViewChild } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import * as _ from 'underscore';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import PlaceResult = google.maps.places.PlaceResult;
import { AddressDetails } from '../address-details';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'address-search-dialog',
    templateUrl: './address-search-dialog.component.html',
})

export class AddressSearchDialogComponent implements OnInit {

    public addressSearchForm: UntypedFormGroup;
    public selectedAddress: AddressDetails;
    private languageFile: any;
    public sessionToken = new google.maps.places.AutocompleteSessionToken();
    @Input() adressType: string = 'address';
    @Output() setAddress: EventEmitter<any> = new EventEmitter();
    @ViewChild('addresstext') addresstext: any;

    queryWait: boolean;
    loadAPI: Promise<any>;

    componentForm = {
        street_number: 'short_name',
        route: 'long_name',
        locality: 'long_name',
        administrative_area_level_1: 'long_name',
        administrative_area_level_2: 'long_name',
        country: 'long_name',
        postal_code: 'short_name',
        subpremise: 'long_name'
    };

    constructor(private route: ActivatedRoute, private router: Router, public dialogRef: MatDialogRef<AddressSearchDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any,
        private fb: UntypedFormBuilder, private formHandlerService: FormHandlerService, private notificationService: NotificationHandlerService, private configs: Configuration,
        private _elementRef: ElementRef, private _renderer: Renderer2
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        this.addressSearchForm = this.fb.group({
            address: ['', Validators.required],
            locality: [{ value: '', disabled: true }],
            street: [{ value: '', disabled: true }],
            nr: [{ value: '', disabled: true }],
            plz: [{ value: '', disabled: true }],
            subpremise: [{ value: '', disabled: false }],
        });

        this.addressSearchForm.controls['address'].valueChanges.subscribe(change => {
            if (!change) {
                this.selectedAddress = null;
            }
        });
    }

    public AddAddress() {
        this.formHandlerService.formValidation(this.addressSearchForm);
        if (this.addressSearchForm.valid && this.selectedAddress) {
            if (this.selectedAddress.subpremise !== undefined && this.addressSearchForm.get('subpremise').value != null) {
                var n = this.selectedAddress.address.lastIndexOf('/');
                var result = this.selectedAddress.address.substring(n + 1);
                this.selectedAddress.subpremise = this.addressSearchForm.get('subpremise').value;
                this.selectedAddress.address = this.addressSearchForm.get('subpremise').value + '/' + result;
            }
            else if (this.selectedAddress.subpremise === undefined && this.addressSearchForm.get('subpremise').value != null) {
                this.selectedAddress.subpremise = this.addressSearchForm.get('subpremise').value;
                this.selectedAddress.address = this.addressSearchForm.get('subpremise').value + '/' + this.selectedAddress.address;
            }
            this.closeDialog({ event: 'Cancel', data: this.selectedAddress });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.DynamicFormBuilder.Components.Address.FaultyAddressErrorMsg);
        }
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    ngAfterViewInit() {
        this.getPlaceAutocomplete();
    }

    private getPlaceAutocomplete() {
        const autocomplete = new google.maps.places.Autocomplete(this.addresstext.nativeElement,
            {
                componentRestrictions: { country: 'AU' },
                types: [this.adressType]
            });
        google.maps.event.addListener(autocomplete, 'place_changed', () => {
            const place = autocomplete.getPlace();
            this.invokeEvent(place);
        });
    }

    invokeEvent(place: PlaceResult) {
        this.setAddress.emit(place);

        var addressObj = {};

        if (place.address_components && place.address_components.length > 0) {
            _.each(place.address_components, function (addressComponent) {
                var addressType = addressComponent.types[0];
                var val = addressComponent[this.componentForm[addressType]];
                addressObj[addressType] = val;

            }, this);
        }

        if (addressObj) {
            this.addressSearchForm.get('street').patchValue(addressObj['route']);
            this.addressSearchForm.get('nr').patchValue(addressObj['street_number']);
            this.addressSearchForm.get('plz').patchValue(addressObj['postal_code']);
            this.addressSearchForm.get('locality').patchValue(addressObj['locality']);
            this.addressSearchForm.get('subpremise').patchValue(addressObj['subpremise']);
        }

        this.selectedAddress = {
            country: addressObj['country'],
            address: place.formatted_address,
            latitude: place.geometry.location.lat(),
            longitude: place.geometry.location.lng(),
            locality: addressObj['locality'],
            postalCode: addressObj['postal_code'],
            state: addressObj['administrative_area_level_1'],
            street: addressObj['route'],
            sublocality: addressObj['administrative_area_level_2'],
            vicinity: place.vicinity,
            subpremise: addressObj['subpremise'],
        };

    }

}