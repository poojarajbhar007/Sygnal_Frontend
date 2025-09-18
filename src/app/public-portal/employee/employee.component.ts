import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '../../../shared/services/global/data.service';
import { finalize } from 'rxjs/operators';
import { NotificationHandlerService } from '../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../shared/utilities/configuration';

@Component({
    selector: 'app-employee',
    templateUrl: './employee.component.html',
    styleUrls: ['./employee.component.scss']
})
export class EmployeeComponent implements OnInit {

    private tId: any;
    private eId: any;
    private authServerUrl: string;

    public prefferdName: string;
    public employeeCode: string;
    public employeeStatus: string;

    constructor(private configs: Configuration, private route: ActivatedRoute, private blockUIService: UILoaderService, private dataService: DataService, private notificationService: NotificationHandlerService) {

        this.authServerUrl = configs.authServerAPIURL;
    }

    ngOnInit(): void {

        this.route.params.subscribe(params => {

            this.tId = params['tid'];
            this.eId = params['eid'];

            this.getEmployeePublicDetails();
        })
    }


    getEmployeePublicDetails() {

        const url: string = this.configs.authUserController + 'GetTenantEmployeeDetails';
        this.blockUIService.startBlockUILoader();

        var params = {

            userGUID: this.eId,
            tenantId: this.tId
        }

        this.dataService
            .PostRequestWithBasicAuth(url, params, this.authServerUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data: any) => {
                if (data != null && !data.isError) {

                    this.prefferdName = data.returnObject.employeePrefferedName;
                    this.employeeCode = data.returnObject.employeeCode;
                    this.employeeStatus = data.returnObject.employeeStatus;
                }
                else {
                    this.notificationService.error(data.loginValidationMessage);
                }

            }, error => () => {
                this.blockUIService.stopBlockUILoader();

            });
    }

}
