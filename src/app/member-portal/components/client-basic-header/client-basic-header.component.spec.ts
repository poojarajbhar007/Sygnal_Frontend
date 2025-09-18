import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientBasicHeaderComponent } from './client-basic-header.component';

describe('ClientBasicHeaderComponent', () => {
  let component: ClientBasicHeaderComponent;
  let fixture: ComponentFixture<ClientBasicHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientBasicHeaderComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientBasicHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
