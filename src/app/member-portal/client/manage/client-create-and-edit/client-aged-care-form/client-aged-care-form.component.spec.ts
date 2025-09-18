import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientAgedCareFormComponent } from './client-aged-care-form.component';

describe('ClientAgedCareFormComponent', () => {
  let component: ClientAgedCareFormComponent;
  let fixture: ComponentFixture<ClientAgedCareFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientAgedCareFormComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientAgedCareFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
