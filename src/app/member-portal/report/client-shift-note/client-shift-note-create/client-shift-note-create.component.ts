import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DataService } from "src/shared/services/global/data.service";
import * as _lodash from 'lodash';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import moment from 'moment';
import * as _ from 'underscore';
import { ClientTypes, Constants } from 'src/shared/constants/constant';


@Component({
  selector: 'app-client-shift-note-create',
  templateUrl: './client-shift-note-create.component.html',
  styleUrls: ['./client-shift-note-create.component.scss']
})
export class ClientShiftNoteCreateComponent implements OnInit {

  public formGroup: FormGroup;
  public minDate: Date;
  public maxDate: Date;
  public subsidiaries: any[];
  public clients: any[];
  public filteredClientList: any[];
  public createdByUsers: any[];
  private submitCallback;
  public categoryTypes: any[];

  constructor(
    public fb: FormBuilder
    , private route: ActivatedRoute
    , private blockUIService: UILoaderService
    , private configService: Configuration
    , private _dataService: DataService
    , private formsHandler: FormHandlerService
    , private notificationService: NotificationHandlerService,
    public _dialogRef: MatDialogRef<ClientShiftNoteCreateComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.createForm();
    this.getClientList();
    this.subsidiaries = this.data.subsidiryList;
    this.createdByUsers = this.data.createdByUsers;
    this.submitCallback = this.data.submitCallback;
    this.categoryTypes = this.data.categoryTypes;
  }

  createForm() {
    this.formGroup = this.fb.group({
      client: new FormControl([], [Validators.required]),
      subsidiaries: new FormControl([], [Validators.required]),     
      categoryTypes: new FormControl([], [Validators.required]), 
      fromDate: new FormControl(moment().subtract(1, 'month').toDate(), [Validators.required]),
      toDate: new FormControl(moment().toDate(), [Validators.required]),
      pageId: 1,
      pageSize: 10
    });

    this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
      this.minDate = value;
    });

    this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
      this.maxDate = value;
    });  
  }

  download() {
    if (this.formGroup.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + 
      this.configService.downloadClientShiftNote;
      const params: any = {
        clients:  this.formGroup.get('client').value[0]?.id == -1 ? this.filteredClientList.map(val => val.id) : this.formGroup.get('client').value?.map(x => x.id),
        StartDate: moment(this.formGroup.get('fromDate').value).utcOffset(0, true).format(),
        EndDate: moment(this.formGroup.get('toDate').value).utcOffset(0, true).format(),
        subsidiaries: this.formGroup.get('subsidiaries').value[0]?.subsidiaryId == -1 ? this.subsidiaries.map(val => val.subsidiaryId) : this.formGroup.get('subsidiaries').value?.map(x => x.subsidiaryId),
        categoryTypes: this.formGroup.get('categoryTypes').value[0]?.value == -1 ? this.categoryTypes.map(val => +val.value) : this.formGroup.get('categoryTypes').value?.map(x => +x.value)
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

  getClientList(event?: any) {
    this.subsidiaries = event;
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.clientController;
    const params: any = {};
    this._dataService.getAllByGet<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    this.clients = data.returnObject;                    
                    if(this.subsidiaries.length > 0){                           
                      this.formGroup.get('client').patchValue(null);
                      const subsidiaryIds = this.subsidiaries.map(x=>x.subsidiaryId);                        
                      this.clients = this.clients.filter(x => subsidiaryIds.some(id => x.subsidiaryId.toString().includes(id)));
                      this.filteredClientList = this.clients.filter(x => subsidiaryIds.some(id => x.subsidiaryId.toString().includes(id)));
                    }                   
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

  filterClients(event) {
    if(event.length === 1 && event[0] === -1) {
      this.filteredClientList = _lodash.cloneDeep(this.clients);
    } else {
      this.formGroup.get('client').reset();
      let idsSet = new Set(event.map(val => val.subsidiaryId));
      this.filteredClientList = this.clients.filter(client => idsSet.has(client.subsidiaryId));
    }
  }
}