import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DataService } from "src/shared/services/global/data.service";
import { State } from '@progress/kendo-data-query';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { CreateShiftDetailsComponent } from '../../../shifts/create-shift-details/create-shift-details.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import moment from 'moment';
import * as _ from 'underscore';
import { ClientTypes, Constants } from 'src/shared/constants/constant';

@Component({
  selector: 'app-create-aged-care-claim',
  templateUrl: './create-aged-care-claim.component.html',
  styleUrls: ['./create-aged-care-claim.component.scss']
})
export class CreateAgedCareClaimComponent implements OnInit {

  public state: State = {
    skip: 0,
    take: 10
  };
  
  private submitCallback;

  public formGroup: FormGroup;

  public users = [];
  public subsidiaries = [];
  public clients = [];
  public timeZones = [];
  public minDate;
  public maxDate;
  public filteredClientList;  
  public filteredSubsidiaryList;
  public filteredUserList;  

  constructor(
    public fb: FormBuilder
    , private route: ActivatedRoute
    , private blockUIService: UILoaderService
    , private configService: Configuration
    , private _dataService: DataService
    , private formsHandler: FormHandlerService
    , private notificationService: NotificationHandlerService,
    public _dialogRef: MatDialogRef<CreateShiftDetailsComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { 
    this.createForm();
    this.submitCallback = data.submitCallback;
  }

  ngOnInit(): void {    
    this.retrieveResourses();    
    this.getClientList();
  }

  createForm() {
    this.formGroup = this.fb.group({
      client: new FormControl([], [Validators.required]),
      subsidiaries: new FormControl([], [Validators.required]),      
      fromDate: new FormControl('', [Validators.required]),
      toDate: new FormControl('', [Validators.required]),
      pageId: 1,
      pageSize: this.state.take
    });

    this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
      this.minDate = value;
    });

    this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
      this.maxDate = value;
    });  
  }

  getClientList(event?: any) {
    this.filteredSubsidiaryList = this.formGroup.get('subsidiaries').value?.map(x => x.subsidiaryId);
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.clientController;
    const params: any = {};
    this._dataService.getAllByGet<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    this.clients = data.returnObject.filter(x => x.clientTypeId === ClientTypes.cdc);                    
                    if(this.filteredSubsidiaryList.length > 0){                           
                      this.formGroup.get('client').patchValue(null);
                      const subsidiaryIds = this.filteredSubsidiaryList;                        
                      this.clients = this.clients.filter(x => subsidiaryIds.some(id => x.subsidiaryId.toString().includes(id)));
                    }                                     
                    this.filteredClientList = this.clients;
                }
            }
            else {
                this.notificationService.error(null);
            }
        },
            error => {
                this.notificationService.error(null);
            });
          }

  retrieveResourses() {    
    this.blockUIService.startBlockUILoader();
    const url = this.configService.shiftDetailsController +
                this.configService.getShiftDetailsfiltrationData;
    var params: any = { IsAllSubsidiaries: true, UserId: '' };
    this._dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {
          if (!data.isError) {            
            this.subsidiaries = data.returnObject.eventSubsidiaryDetails;           
            this.filteredSubsidiaryList = this.subsidiaries;
          }
          else { this.notificationService.error(data.messages[0].description); }
        }
      }, error => () => { console.log('error'); this.notificationService.error(null); });
  }

  download() {
    if (this.formGroup.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + 
      this.configService.downloadAgedCareClaim;
      const params: any = {
        clients:  this.formGroup.get('client').value.length === this.clients.length ? [] : this.formGroup.get('client').value?.map(x => x.id),
        StartDate: moment(this.formGroup.get('fromDate').value).utcOffset(0, true).format(),
        EndDate: moment(this.formGroup.get('toDate').value).utcOffset(0, true).format(),
        subsidiaries: this.formGroup.get('subsidiaries').value?.map(x => x.subsidiaryId)
      };
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!!this.submitCallback) {
              this.submitCallback(true);
          }
          this._dialogRef.close();
          }
          else { this.notificationService.error(null); }
        }, () => { this.notificationService.error(null); });
    }
    else {
      this.formsHandler.formValidation(this.formGroup);
    }
  }    
}