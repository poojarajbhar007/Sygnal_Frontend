import { Component, EventEmitter, Inject, OnInit, Output, ViewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AddressDetails } from '../../../../components/11-address/address-details';
import * as _ from 'underscore';
import PlaceResult = google.maps.places.PlaceResult;
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';



@Component({
    selector: 'client-address-add-dialog-component',
    templateUrl: './client-address-add-dialog.component.html'
})

export class ClientAdressAddDialogComponent extends FormHandlerService {

    public get data(): any { return this._data; }
    public set data(value: any) { this._data = value; }

    private clientId = 0;
    private id = 0;

    onAdd = new EventEmitter();

    private languageFile: any;

    public addressSearchForm: UntypedFormGroup;
    public selectedAddress: AddressDetails;

    public sessionToken = new google.maps.places.AutocompleteSessionToken();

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

    @Output() setAddress: EventEmitter<any> = new EventEmitter();
    @ViewChild('addresstext') addresstext: any;

    constructor(public dialogRef: MatDialogRef<ClientAdressAddDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public _data: any
        , public fb: UntypedFormBuilder
        , private blockUIService: UILoaderService
        , private _dataService: DataService
        , private configs: Configuration
        , private notificationService: NotificationHandlerService) {
        super();
        this.languageFile = configs.languageFileObject;
        this.createForm();
    }

    createForm() {
        this.addressSearchForm = this.fb.group({
            id: 0,
            locationName: ['', Validators.required],
            isFavourite: false,
            clientId: this.data.clientId,
            addressDetailsId: 0,
            isActive: true,
            addressDetails: this.fb.group({
                id: 0,
                address: ['', Validators.required],
                locality: [{ value: '', disabled: true }],
                street: [{ value: '', disabled: true }],
                nr: [{ value: '', disabled: true }],
                plz: [{ value: '', disabled: true }],
                subpremise: [{ value: '', disabled: false }],
                country: '',
                latitude: 0,
                longitude: 0,
                postalCode: 0,
                state: '',
                sublocality: '',
                vicinity: '',
                isActive: true
            })
        });

        this.addressSearchForm.controls['addressDetails'].get('address').valueChanges.subscribe(change => {
            if (!change) { this.selectedAddress = null; }
            if(change === "")
            {
                this.addressSearchForm.get('addressDetails.plz').reset();
                this.addressSearchForm.get('addressDetails.locality').reset();
                this.addressSearchForm.get('addressDetails.subpremise').reset();
                this.addressSearchForm.get('addressDetails.nr').reset();
                this.addressSearchForm.get('addressDetails.postalCode').reset();
                this.addressSearchForm.get('addressDetails.vicinity').reset();
            }
        });

        this.bindData();
    }

    bindData() {
        if (this.data.dataItem !== undefined && this.data.dataItem !== null) {
            this.addressSearchForm.patchValue(this.data.dataItem);
            if (this.data.dataItem.addressDetails?.postalCode > 0) {
                this.addressSearchForm.controls['addressDetails'].get('plz').patchValue(this.data.dataItem.addressDetails?.postalCode);
            }
        }
    }

    ngAfterViewInit() {
        this.getPlaceAutocomplete();
    }

    private getPlaceAutocomplete() {
        const autocomplete = new google.maps.places.Autocomplete(this.addresstext.nativeElement,
            {
                componentRestrictions: { country: 'AU' },
                types: [undefined]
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

        if (addressObj) {
            this.addressSearchForm.get('addressDetails.address').patchValue(this.selectedAddress.address);
            this.addressSearchForm.get('addressDetails.street').patchValue(addressObj['route']);
            this.addressSearchForm.get('addressDetails.nr').patchValue(addressObj['street_number']);
            this.addressSearchForm.get('addressDetails.plz').patchValue(addressObj['postal_code']);
            this.addressSearchForm.get('addressDetails.locality').patchValue(addressObj['locality']);
            this.addressSearchForm.get('addressDetails.subpremise').patchValue(addressObj['subpremise']);
            this.addressSearchForm.get('addressDetails.country').patchValue(this.selectedAddress.country);
            this.addressSearchForm.get('addressDetails.latitude').patchValue(this.selectedAddress.latitude);
            this.addressSearchForm.get('addressDetails.longitude').patchValue(this.selectedAddress.longitude);
            this.addressSearchForm.get('addressDetails.locality').patchValue(this.selectedAddress.locality);
            this.addressSearchForm.get('addressDetails.postalCode').patchValue(this.selectedAddress.postalCode);
            this.addressSearchForm.get('addressDetails.state').patchValue(this.selectedAddress.state);
            this.addressSearchForm.get('addressDetails.sublocality').patchValue(this.selectedAddress.sublocality);
            this.addressSearchForm.get('addressDetails.vicinity').patchValue(this.selectedAddress.vicinity);
        }


    }

    clientAddress(para: any) {
        if (para.addressDetails.subpremise !== undefined && para.addressDetails.subpremise != "" && this.addressSearchForm.get('addressDetails.subpremise').value != null) {
            var n = para.addressDetails.address.lastIndexOf('/');
            var result = para.addressDetails.address.substring(n + 1);
            para.addressDetails.subpremise = this.addressSearchForm.get('addressDetails.subpremise').value;
            para.addressDetails.address = this.addressSearchForm.get('addressDetails.subpremise').value + '/' + result;
            this.addressSearchForm.get('addressDetails.address').patchValue(para.addressDetails.address);
        }
        else if (para.addressDetails.subpremise === undefined && this.addressSearchForm.get('addressDetails.subpremise').value != null) {
            para.addressDetails.subpremise = this.addressSearchForm.get('addressDetails.subpremise').value;
            para.addressDetails.address = this.addressSearchForm.get('addressDetails.subpremise').value + '/' + para.addressDetails.address;
            this.addressSearchForm.get('addressDetails.address').patchValue(para.addressDetails.address);
        }
        else if (this.addressSearchForm.get('addressDetails.subpremise').value == null || this.addressSearchForm.get('addressDetails.subpremise').value == "") {
            var n = para.addressDetails.address.lastIndexOf('/');
            var result = para.addressDetails.address.substring(n + 1);
            if (n != -1) {
                para.addressDetails.address = result;
                this.addressSearchForm.get('addressDetails.address').patchValue(para.addressDetails.address);
            }
        }
    }

    public save() {
        if (this.addressSearchForm.valid && this.selectedAddress) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.clientAddressController;
            const params = this.addressSearchForm.getRawValue();
            this.clientAddress(params);
            this._dataService.add<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (response) {
                                if (params.id != 0) {
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
                                } else {
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.SuccessMessage, title: "" });
                                }

                                this.onAdd.emit();
                            }
                        }
                        else { this.notificationService.error(data.messages[0].description); }
                    }
                },
                    error => () => { console.log('error'); this.notificationService.error(null); });
        }
        else {
            if (this.selectedAddress) {
                this.formValidation(this.addressSearchForm);
            }
            else {
                this.notificationService.error(this.languageFile.default.App.Dashboard.DynamicFormBuilder.Components.Address.FaultyAddressErrorMsg);
            }
        }
    }

    clearFields() {
        this.addressSearchForm.reset();
    }
}