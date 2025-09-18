import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientOffBoardingDialogComponent } from './client-off-boarding-dialog.component';

describe('ClientOffBoardingDialogComponent', () => {
  let component: ClientOffBoardingDialogComponent;
  let fixture: ComponentFixture<ClientOffBoardingDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientOffBoardingDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClientOffBoardingDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
