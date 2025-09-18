import { Component, OnInit, ViewChild, Inject, AfterViewInit } from '@angular/core';
import PlaceResult = google.maps.places.PlaceResult;
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { CreateEmployeeComponent } from '../create-employee.component';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';

@Component({
  selector: 'app-employee-address-popup',
  templateUrl: './employee-address-popup.component.html',
  styleUrls: ['./employee-address-popup.component.scss']
})
export class EmployeeAddressPopupComponent implements OnInit, AfterViewInit {

  public addressSearchForm: UntypedFormGroup;
  public selectedAddress: any;
  private languageFile: any;
  public addressData: any = [];
  public filterdSuburbIds: any = [];

  @ViewChild('addresstext') addresstext: any;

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

  constructor(public fb: UntypedFormBuilder, public formHandlerService: FormHandlerService, public notificationService: NotificationHandlerService, private configs: Configuration, public dialogRef: MatDialogRef<CreateEmployeeComponent>, @Inject(MAT_DIALOG_DATA) public data: any, public _dataService: DataService, public blockUIService: UILoaderService, public dialog: MatDialogRef<EmployeeAddressPopupComponent>) {
    this.languageFile = configs.languageFileObject;
  }

  ngOnInit(): void {

    this.addressSearchForm = this.fb.group({
      address: ['', Validators.required],
      door: [null],
      street: [{ value: null, disabled: true }],
      postalCode: [{ value: null, disabled: true }],
      locality: [{ value: null, disabled: true }],
      state: [{ value: null, disabled: true }],
    });

    if(this.data == "Work") {
      this.getReferenceDataforAddress();
    }

    this.addressSearchForm.controls['address'].valueChanges.subscribe(change => {
      if (!change) {
        this.selectedAddress = null;
      }
    });
  }

  public addAddress() {
    this.formHandlerService.formValidation(this.addressSearchForm);
    if (this.addressSearchForm.valid && this.selectedAddress) {
      if (this.filterdSuburbIds.length > 0) {
        var n = this.selectedAddress.address.lastIndexOf('/');
        var result = this.selectedAddress.address.substring(n + 1);
        this.selectedAddress.area = this.filterdSuburbIds[0].name;
        this.selectedAddress.address = this.filterdSuburbIds[0].name + '/' + result;
      }
      if(this.data == "General"){
        this.dialogRef.close({ event: 'Cancel', data: this.selectedAddress.address, title: 'General' })
      }
      if(this.data == "Work"){
        this.dialogRef.close({ event: 'Cancel', data: this.selectedAddress.address, title: 'Work', suburbId: this.filterdSuburbIds.length > 0 ? this.filterdSuburbIds[0].value : null});
      }
      if(this.data == "Client-Address"){
        this.dialogRef.close({ event: 'Cancel', data: this.selectedAddress, title: 'Client-Address' });
      }
      if(this.data == "User-Profile"){
        this.dialogRef.close({ event: 'Cancel', data: this.selectedAddress.address, title: 'User-Profile' });
      }
      if(this.data == "Billing"){
        this.dialogRef.close({ event: 'Cancel', data: this.selectedAddress, title: 'Billing' });
      }
    }
    else {
      this.notificationService.error(this.languageFile.default.App.Dashboard.DynamicFormBuilder.Components.Address.FaultyAddressErrorMsg);
    }
  }

  public closePopup() {
    this.dialog.close();
  }

  ngAfterViewInit() {
    this.getPlaceAutocomplete();
  }

  private getPlaceAutocomplete() {
    const autocomplete = new google.maps.places.Autocomplete(this.addresstext.nativeElement,
      {
        componentRestrictions: { country: 'AU' },
        types: ['address']
      });
    google.maps.event.addListener(autocomplete, 'place_changed', () => {
      const place = autocomplete.getPlace();
      this.invokeEvent(place);
    });
  }

  invokeEvent(place: PlaceResult) {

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
      locality: addressObj['locality'],
      address: place.formatted_address,
      latitude: place.geometry.location.lat(),
      longitude: place.geometry.location.lng(),
      postalCode: addressObj['postal_code'],
      state: addressObj['administrative_area_level_1'],
      street: addressObj['route'],
      sublocality: addressObj['administrative_area_level_2'],
      vicinity: place.vicinity,
      door: addressObj['street_number'] ? addressObj['street_number'] : null,
    };

    if (this.data === 'Work' && this.addressData.length > 0) {
      const suburb = addressObj['sublocality'] || addressObj['locality'];
      if (suburb) {
        const localityShortName = place.address_components.find(ac => ac.types.includes('locality'))?.short_name;

        this.filterdSuburbIds = this.addressData.filter(elm => {
          return elm.name.trim().toUpperCase() === suburb.trim().toUpperCase() ||
            (localityShortName && elm.name.trim().toUpperCase() === localityShortName.trim().toUpperCase());
        });
      }
    }

    if (addressObj) {
      place.formatted_address ? this.addressSearchForm.controls.address.setValue(this.selectedAddress.address) : null;
      addressObj['route'] ? this.addressSearchForm.controls.street.setValue(addressObj['route']) : null;
      addressObj['street_number'] ? this.addressSearchForm.controls.door.setValue(addressObj['street_number']) : null;
      addressObj['postal_code'] ? this.addressSearchForm.controls.postalCode.setValue(addressObj['postal_code']) : null;
      addressObj['locality'] ? this.addressSearchForm.controls.locality.setValue(addressObj['locality']) : null;
      addressObj['administrative_area_level_1'] ? this.addressSearchForm.controls.state.setValue(addressObj['administrative_area_level_1']) : null;
    }
  }
  public getReferenceDataforAddress(): void {
    this.blockUIService.startBlockUILoader();
    const url: string = this.configs.referenceData + '[{"typeId":53,"filterId":null,"userId":null}]';
    var params: any = {};

    this._dataService
      .getAllByGet<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null && !_.isEmpty(data.returnObject)) {
          this.addressData = data.returnObject;
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

}
