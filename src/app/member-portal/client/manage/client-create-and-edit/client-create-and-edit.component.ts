import { Component, OnInit, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as _ from 'underscore';
import { ClientTypes } from 'src/shared/constants/constant';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { finalize } from 'rxjs/operators';

@Component({
    selector: 'app-client-create-and-edit',
    templateUrl: './client-create-and-edit.component.html',
    styleUrls: ['./client-create-and-edit.component.scss']
})
export class ClientCreateAndEditComponent implements OnInit {

    public tabIndex = 0;
    public isEdit: boolean = false;
    public clientTypes = ClientTypes;
    public userUniqueId: number = 0;
    public formHeaderId: number;
    public formHeaderAnswersId: number;

    isEnableNdis: boolean = false;
    isEnablePrivate: boolean = false;
    isEnableAgedCare: boolean = false;
    isEnableICare: boolean = false;

    ndisText: string;
    privateText: string;
    agedCareText: string;
    iCareText: string;

    constructor(
        public dialogRef: MatDialogRef<ClientCreateAndEditComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any,
        public config: Configuration,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private configs: Configuration
    ) {}
    
    ngOnInit(): void {
        if(this.data.clientId > 0) {
            this.isEdit = true;
            this.getSavedClientApi(this.data.clientId);
        } else {
            this.getSavedClientApi();
        }
        this.setClientTypeEnableStatusAndNaming();
    }

    tabClick(event: MatTabChangeEvent): void {
        this.tabIndex = event.index;
    }

    clientCreated() {
        this.dialogRef.close();
    }
    public numberOnly(event){
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57)) {
          return false;
        }
        return true;
      } 

    setClientTypeEnableStatusAndNaming(){
        this.isEnableNdis = this.data.clientTypes?.filter(o => o.value == this.clientTypes.ndis)?.length > 0;
        this.isEnablePrivate = this.data.clientTypes?.filter(o => o.value == this.clientTypes.private)?.length > 0;
        this.isEnableAgedCare = this.data.clientTypes?.filter(o => o.value == this.clientTypes.cdc)?.length > 0;
        this.isEnableICare = this.data.clientTypes?.filter(o => o.value == this.clientTypes.icare)?.length > 0;

        this.ndisText = this.data.clientTypes?.filter(o => o.value == this.clientTypes.ndis)[0]?.name;
        this.privateText = this.data.clientTypes?.filter(o => o.value == this.clientTypes.private)[0]?.name;
        this.agedCareText = this.data.clientTypes?.filter(o => o.value == this.clientTypes.cdc)[0]?.name;
        this.iCareText = this.data.clientTypes?.filter(o => o.value == this.clientTypes.icare)[0]?.name;
    }

    public getSavedClientApi(clientId?: number) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientController + this.configs.findClientById;
        var params: any = {
            id: Number(clientId ? clientId : this.userUniqueId)
        };

        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.formHeaderId = data.returnObject.clientFormHeaderId == null ? 0 : data.returnObject.clientFormHeaderId;
                            this.formHeaderAnswersId = data.returnObject.formHeaderAnswersId;
                        }
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }
}
